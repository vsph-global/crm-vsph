import {canDoAction} from "./modules.js";
import {isEmployee} from "./roles.js";

// Mirror the task list's tenant/assignee scope, never a browser-supplied user ID.
// Platform-wide browsing is intentionally not enriched: the CRM outreach view is tenant-local.
export function outreachScope(user,tenantScope) {
  if(!tenantScope?.tenant_fk||!canDoAction(user,"CONTACTS","VIEW"))return {available:false,taskWhere:null};
  return {available:true,tenantScope,taskWhere:canDoAction(user,"TASKS","VIEW")?{
    ...tenantScope,task_deleted_at:null,task_status:{in:["TODO","IN_PROGRESS","BLOCKED"]},
    task_due_date:{not:null},...(isEmployee(user)?{task_user_fk:user.id}:{}),
  }:null};
}
export function dueContactPredicate(scope,now) {
  if(!scope.available||!scope.taskWhere)return null;
  return {tasks:{some:{...scope.taskWhere,task_due_date:{lte:now}}}};
}
export async function loadOutreach(prisma,contacts,scope,now) {
  if(!scope.available)return contacts.map(contact=>({...contact,outreach:{status:"unavailable",followup:{status:"unavailable"}}}));
  const ids=contacts.map(c=>c.contact_id);
  if(!ids.length)return contacts;
  // At most three aggregate queries for the returned page, irrespective of row count.
  // A tenant mismatch on a linked record is excluded even if the FK points to a visible contact.
  const [calls,entries,tasks]=await Promise.all([
    prisma.call.groupBy({by:["call_contact_fk"],where:{...scope.tenantScope,call_deleted_at:null,call_contact_fk:{in:ids},call_created_at:{lte:now}},_max:{call_created_at:true}}),
    prisma.contact_activity_entry.groupBy({by:["contact_fk"],where:{...scope.tenantScope,entry_deleted_at:null,contact_fk:{in:ids},entry_kind:{in:["EMAIL","MEETING","LINKEDIN"]},entry_occurred_at:{lte:now}},_max:{entry_occurred_at:true}}),
    scope.taskWhere?prisma.task.groupBy({by:["task_contact_fk"],where:{...scope.taskWhere,task_contact_fk:{in:ids}},_min:{task_due_date:true}}):Promise.resolve([]),
  ]);
  const last=new Map(),next=new Map(tasks.map(t=>[t.task_contact_fk,t._min.task_due_date]));
  for(const row of calls)if(row._max.call_created_at)last.set(row.call_contact_fk,row._max.call_created_at);
  for(const row of entries){const date=row._max.entry_occurred_at;if(date&&(!last.has(row.contact_fk)||date>last.get(row.contact_fk)))last.set(row.contact_fk,date);}
  return contacts.map(contact=>{
    const date=next.get(contact.contact_id)||null;
    return {...contact,outreach:{status:"available",lastInteractionAt:last.get(contact.contact_id)||null,
      followup:!scope.taskWhere?{status:"restricted"}:{status:"available",dueAt:date,due:date!==null&&date<=now}}};
  });
}

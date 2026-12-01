// Synthetic workspace adapter only. Production authorization remains server-side.
import { taskGroup, taskEditable } from "../components/task/taskWorkspace.mjs";

export function previewTaskList(records, query, actor, employee, instant = new Date()) {
  const now = new Date(instant), end = new Date(query.day_end), start = new Date(query.day_start);
  const asOf = now.toISOString(), dayEnd = end.toISOString();
  const search=(query.search||"").trim().toLowerCase();
  const filtered=records.filter(t=>!t.task_deleted_at&&
    (!(employee||query.scope==="mine")||t.task_user_fk===actor)&&
    (employee||query.scope==="mine"||!query.assigned_to||t.task_user_fk===query.assigned_to)&&
    (!query.status||t.task_status===query.status)&&(!query.priority||t.task_priority===query.priority)&&
    (!query.deadline||taskGroup(t,asOf,dayEnd)===query.deadline)&&
    (!search||[t.task_subject,t.task_description].some(s=>String(s||"").toLowerCase().includes(search))));
  const sort=query.sort||"due_asc";
  const date=(value)=>value?Date.parse(value):null;
  function compare(a,b) {
    let n=0;
    if(sort==="subject_asc")n=String(a.task_subject||"").localeCompare(String(b.task_subject||""));
    else if(sort.startsWith("created"))n=(date(a.task_created_at)||0)-(date(b.task_created_at)||0);
    else {const x=date(a.task_due_date),y=date(b.task_due_date);if(x===null||y===null){if(x!==y)return x===null?1:-1;}else n=x-y;}
    if(sort.endsWith("_desc"))n=-n;
    return n||a.task_id.localeCompare(b.task_id);
  }
  filtered.sort(compare);
  const active=filtered.filter(t=>t.task_status!=="COMPLETED");
  const inDay=value=>Boolean(value)&&Date.parse(value)>=+start&&Date.parse(value)<+end;
  const page=Number(query.page||1),limit=Number(query.limit||20);
  return {success:true,data:filtered.slice((page-1)*limit,page*limit).map(t=>Object.fromEntries(Object.entries(t).filter(([key])=>key!=="task_updates"))),pagination:{totalRecords:filtered.length,currentPage:page,totalPages:Math.ceil(filtered.length/limit)},
    summary:{active:active.length,dueToday:active.filter(t=>inDay(t.task_due_date)).length,overdue:active.filter(t=>t.task_due_date&&Date.parse(t.task_due_date)<+now).length,completedToday:filtered.filter(t=>t.task_status==="COMPLETED"&&inDay(t.task_completed_at)).length},asOf,dayEnd};
}
const users=[
  {user_id:"task-employee",user_name:"Maya Rao",user_role:"SALES",tenant_fk:"preview-tenant",user_status:true},
  {user_id:"task-colleague",user_name:"Arjun Mehta",user_role:"SALES",tenant_fk:"preview-tenant",user_status:true},
  {user_id:"task-manager",user_name:"Demo Manager",user_role:"ADMIN",tenant_fk:"preview-tenant",user_status:true},
];
const moves={TODO:["TODO","IN_PROGRESS","BLOCKED","COMPLETED"],IN_PROGRESS:["TODO","IN_PROGRESS","BLOCKED","COMPLETED"],BLOCKED:["TODO","IN_PROGRESS","BLOCKED"],COMPLETED:["IN_PROGRESS","COMPLETED"]};
export function createTasksPreviewStore({employee=false,readonly=false,empty=false,failFirst=false,failWrite=false,now=()=>new Date()}={}) {
  const actor=employee?users[0]:users[2],role=employee?"EMPLOYEE":"ORG_ADMIN";
  let failed=failFirst,writeFailure=failWrite,serial=0;
  const instant=new Date(now()),base=instant.getTime();
  const names=["Follow up with Atlas","Prepare sponsorship proposal","Research qualified prospects","Confirm meeting with Cedar","Send revised proposal","Review campaign replies","Update lead notes","Call shortlisted prospects"];
  let tasks=empty?[]:Array.from({length:28},(_,i)=>{
    const user=users[i%2],status=i===0?"TODO":["TODO","IN_PROGRESS","BLOCKED","COMPLETED"][i%4];
    return {task_id:"preview-task-"+(i+1),task_contact_fk:i===0?"preview-task-contact":null,tenant_fk:"preview-tenant",task_subject:names[i]||"Prospect follow-up "+(i+1),task_description:i%3===0?"Review the last conversation and record the next action.":"",task_priority:["HIGH","NORMAL","LOW"][i%3],task_status:status,task_progress:status==="COMPLETED"?100:i%3*25,task_user_fk:user.user_id,user,task_assigned_by_fk:users[2].user_id,task_assigned_by:users[2],task_due_date:i%7===6?null:new Date(base+(i===0?-7200000:(i%5-2)*86400000+3600000)).toISOString(),task_completed_at:status==="COMPLETED"?instant.toISOString():null,task_created_at:new Date(base-i*86400000).toISOString(),task_updates:[]};
  });
  const ok=data=>({success:true,data:structuredClone(data)});
  const fail=message=>({success:false,message});
  async function request(method,endpoint,payload={}) {
    const url=new URL(endpoint,"https://preview.invalid");
    if(url.origin!=="https://preview.invalid")throw Error("External request blocked");
    const path=url.pathname,query=Object.fromEntries(url.searchParams),timestamp=new Date(now()).toISOString();
    if(method==="GET"&&path==="/api/users")return ok(employee?[actor]:users);
    if(method==="GET"&&path==="/api/search")return ok([]);
    if(method==="GET"&&path==="/api/contacts/preview-task-contact")return employee?fail("Contact access denied"):ok({contact_id:"preview-task-contact",contact_code:"PREVIEW-CON-01",contact_firstname:"Asha",contact_lastname:"Mehta"});
    if(method==="GET"&&path==="/api/tasks"){
      if(failed){failed=false;throw Error("Simulated list failure");}
      return structuredClone(previewTaskList(tasks,query,actor.user_id,employee,now()));
    }
    const match=/^\/api\/tasks\/([^/]+)$/.exec(path),task=match?tasks.find(t=>t.task_id===decodeURIComponent(match[1])):null;
    if(method==="GET"&&match)return task&&(!employee||task.task_user_fk===actor.user_id)?ok(task):fail("Task not found");
    if(readonly)return fail("Read-only preview");
    if(writeFailure&&path.startsWith("/api/tasks")&&method!=="GET"){writeFailure=false;return fail("Simulated preview failure");}
    if(method==="POST"&&path==="/api/tasks"){
      const assignee=users.find(u=>u.user_id===(payload.task_user_fk||actor.user_id));
      if(!assignee||(employee?assignee.user_id!==actor.user_id:assignee.user_role==="ADMIN"))return fail("Invalid assignment");
      const subject=String(payload.task_subject||"").trim();if(!subject)return fail("Task subject is required");
      const record={...payload,tenant_fk:"preview-tenant",task_id:"created-task-"+(++serial),task_subject:subject,task_user_fk:assignee.user_id,user:assignee,task_assigned_by_fk:actor.user_id,task_assigned_by:actor,task_status:payload.task_status||"TODO",task_priority:payload.task_priority||"NORMAL",task_progress:payload.task_progress??0,task_due_date:payload.task_due_date||null,task_created_at:timestamp,task_completed_at:payload.task_status==="COMPLETED"?timestamp:null,task_updates:[]};
      tasks.push(record);return {...ok(record),...record};
    }
    if(match&&!task)return fail("Task not found");
    if(task&&["PUT","PATCH"].includes(method)){
      if(!taskEditable(role,actor.user_id,task))return fail("Task update denied");
      const status=payload.task_status??task.task_status,progress=payload.task_progress??task.task_progress;
      if(!Object.hasOwn(moves,status)||!Number.isInteger(progress)||progress<0||progress>100)return fail("Invalid task update");
      if(employee&&(!moves[task.task_status].includes(status)||Object.keys(payload).some(k=>!["task_status","task_progress","note",...(task.task_assigned_by_fk===actor.user_id&&task.task_status!=="COMPLETED"?["task_due_date"]:[])].includes(k))))return fail("Employee update denied");
      const user=payload.task_user_fk?users.find(u=>u.user_id===payload.task_user_fk):task.user;
      if(!user||(!employee&&user.user_role==="ADMIN"))return fail("Invalid assignment");
      const updated={...task,...payload,user,task_status:status,task_progress:progress,task_completed_at:status==="COMPLETED"?task.task_completed_at||timestamp:null};
      if(status!==task.task_status||progress!==task.task_progress||payload.note)updated.task_updates=[{task_update_id:"update-"+(++serial),previous_status:task.task_status,new_status:status,previous_progress:task.task_progress,new_progress:progress,note:payload.note,created_at:timestamp,user:actor},...task.task_updates];
      tasks=tasks.map(t=>t===task?updated:t);return {...ok(updated),...updated};
    }
    if(task&&method==="DELETE"){if(employee)return fail("Delete denied");tasks=tasks.filter(t=>t!==task);return {success:true};}
    throw Error("Request outside Tasks preview");
  }
  return {request,actor};
}

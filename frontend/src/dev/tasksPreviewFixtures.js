// Synthetic workspace adapter only. Production authorization remains server-side.
import { taskGroup, taskEditable } from "../components/task/taskWorkspace.mjs";

export function previewTaskList(records, query, actor, employee, instant = new Date()) {
  const now = new Date(instant), end = new Date(query.day_end), start = new Date(query.day_start);
  const asOf = now.toISOString(), dayEnd = end.toISOString();
  const search=(query.search||"").trim().toLowerCase();
  const filtered=records.filter(t=>!t.task_deleted_at&&
    (!(employee||query.scope==="mine")||t.task_user_fk===actor)&&
    (employee||query.scope==="mine"||!query.assigned_to||t.task_user_fk===(query.assigned_to==="__unassigned__"?null:query.assigned_to))&&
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
const starters=[
  ["outreach-10","Outreach 10","Send 10 outreach messages",10,"messages","Outreach"],
  ["outreach-20","Outreach 20","Send 20 outreach messages",20,"messages","Outreach"],
  ["calls-10","Cold calls 10","Make 10 cold calls",10,"calls","Calls"],
  ["email-15","Emails 15","Send 15 emails",15,"emails","Outreach"],
  ["followup-5","Follow-ups 5","Follow up with 5 prospects",5,"follow-ups","Follow-up"],
  ["research-10","Research 10","Research 10 prospects",10,"prospects","Research"],
].map(([id,name,subject,target,unit,category])=>({template_id:"starter-"+id,name,subject,target,unit,category,priority:"NORMAL",due_days:1,active:true,builtin:true}));
const moves={TODO:["TODO","IN_PROGRESS","BLOCKED","COMPLETED"],IN_PROGRESS:["TODO","IN_PROGRESS","BLOCKED","COMPLETED"],BLOCKED:["TODO","IN_PROGRESS","BLOCKED"],COMPLETED:["IN_PROGRESS","COMPLETED"]};
export function createTasksPreviewStore({employee=false,readonly=false,empty=false,failFirst=false,failWrite=false,now=()=>new Date()}={}) {
  const actor=employee?users[0]:users[2],role=employee?"EMPLOYEE":"ORG_ADMIN";
  let failed=failFirst,writeFailure=failWrite,serial=0,templates=[];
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
    if(method==="GET"&&path==="/api/tasks/workload"){
      if(employee)return fail("Organization managers only.");
      const visible=tasks.filter(t=>!t.task_deleted_at),nowTime=+new Date(now()),start=Date.parse(query.day_start),end=Date.parse(query.day_end);
      const active=rows=>rows.filter(t=>t.task_status!=="COMPLETED"),late=rows=>active(rows).filter(t=>t.task_due_date&&Date.parse(t.task_due_date)<nowTime),due=rows=>active(rows).filter(t=>t.task_due_date&&Date.parse(t.task_due_date)>=start&&Date.parse(t.task_due_date)<end);
      const page=Number(query.page||1),limit=Number(query.limit||10),members=users.filter(u=>u.user_name.toLowerCase().includes((query.search||"").toLowerCase())).sort((a,b)=>a.user_name.localeCompare(b.user_name));
      const data=members.slice((page-1)*limit,page*limit).map(u=>{
        const own=visible.filter(t=>t.task_user_fk===u.user_id);
        return {...u,counts:{total:own.length,active:active(own).length,TODO:own.filter(t=>t.task_status==="TODO").length,IN_PROGRESS:own.filter(t=>t.task_status==="IN_PROGRESS").length,BLOCKED:own.filter(t=>t.task_status==="BLOCKED").length,COMPLETED:own.filter(t=>t.task_status==="COMPLETED").length,overdue:late(own).length,dueToday:due(own).length}};
      });
      return {success:true,data,summary:{active:active(visible).length,overdue:late(visible).length,blocked:visible.filter(t=>t.task_status==="BLOCKED").length,completedToday:visible.filter(t=>t.task_status==="COMPLETED"&&Date.parse(t.task_completed_at)>=start&&Date.parse(t.task_completed_at)<end).length,unassigned:active(visible).filter(t=>!t.task_user_fk).length},pagination:{totalRecords:members.length,currentPage:page,totalPages:Math.ceil(members.length/limit)}};
    }
    if(method==="GET"&&path==="/api/tasks/templates"){
      const rows=templates.filter(t=>!employee||t.active),page=Number(query.page||1),limit=Number(query.limit||10);
      return {success:true,data:structuredClone(rows.slice((page-1)*limit,page*limit)),starters:structuredClone(starters),pagination:{totalRecords:rows.length,currentPage:page,totalPages:Math.ceil(rows.length/limit)}};
    }
    if(path==="/api/tasks/templates"&&method==="POST"){
      if(employee||readonly)return fail("Only managers can administer templates");
      if(!payload.name?.trim()||!payload.subject?.trim()||(payload.target!=null&&(!Number.isInteger(payload.target)||payload.target<=0||!payload.unit?.trim())))return fail("Invalid template");
      const template={...payload,template_id:"custom-template-"+(++serial),active:true};
      templates.push(template);return ok(template);
    }
    if(path.startsWith("/api/tasks/templates/")&&method==="PATCH"){
      if(employee||readonly)return fail("Only managers can administer templates");
      const id=decodeURIComponent(path.split("/").at(-1)),old=templates.find(t=>t.template_id===id);
      if(!old)return fail("Template unavailable");
      const next={...old,...payload};if(!next.name?.trim()||!next.subject?.trim()||(next.target!=null&&(!Number.isInteger(next.target)||next.target<=0||!next.unit?.trim())))return fail("Invalid template");
      templates=templates.map(t=>t===old?next:t);return ok(next);
    }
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
      const template=payload.template_id?[...starters,...templates].find(t=>t.active&&t.template_id===payload.template_id):null;
      if(payload.template_id&&!template)return fail("Template unavailable");
      const subject=String(template?.subject||payload.task_subject||"").trim();if(!subject)return fail("Task subject is required");
      const record={...payload,tenant_fk:"preview-tenant",task_id:"created-task-"+(++serial),task_subject:subject,task_user_fk:assignee.user_id,user:assignee,task_assigned_by_fk:actor.user_id,task_assigned_by:actor,task_status:payload.task_status||"TODO",task_priority:payload.task_priority||"NORMAL",task_progress:payload.task_progress??0,task_due_date:payload.task_due_date||null,task_created_at:timestamp,task_completed_at:payload.task_status==="COMPLETED"?timestamp:null,task_updates:[]};
      record.task_revision=0;
      if(template)Object.assign(record,{task_template_key:template.template_id,task_template_name:template.name,task_category:template.category,task_subject:template.subject,task_description:template.description||null,task_priority:template.priority,task_target:template.target,task_unit:template.unit,task_quantity:template.target==null?null:0,task_status:"TODO",task_progress:0,task_completed_at:null,task_due_date:payload.task_due_date!==undefined?payload.task_due_date:template.due_days==null?null:new Date(+new Date(now())+template.due_days*86400000).toISOString()});
      tasks.push(record);return {...ok(record),...record};
    }
    if(match&&!task)return fail("Task not found");
    if(task&&["PUT","PATCH"].includes(method)){
      if(!taskEditable(role,actor.user_id,task))return fail("Task update denied");
      if(payload.task_revision!==undefined&&payload.task_revision!==(task.task_revision??0))return fail("Task changed. Refresh and retry.");
      const status=payload.task_status??task.task_status;
      let progress=payload.task_progress??task.task_progress,quantity=task.task_quantity;
      if(payload.task_quantity!==undefined){if(task.task_target==null||!Number.isInteger(payload.task_quantity)||payload.task_quantity<0||payload.task_quantity>1000000000||payload.task_revision!==(task.task_revision??0))return fail("Invalid quantity or stale task");quantity=payload.task_quantity;}
      if(task.task_target!=null){progress=Math.min(100,Math.floor(quantity*100/task.task_target));if(payload.task_progress!==undefined&&payload.task_progress!==progress)return fail("Progress is calculated from quantity");if(status==="COMPLETED"&&quantity<task.task_target)return fail("Reach the target before completing this task");}
      if(!Object.hasOwn(moves,status)||!Number.isInteger(progress)||progress<0||progress>100)return fail("Invalid task update");
      if(employee&&(!moves[task.task_status].includes(status)||Object.keys(payload).some(k=>!["task_status","task_progress","note","task_quantity","task_revision",...(task.task_assigned_by_fk===actor.user_id&&task.task_status!=="COMPLETED"?["task_due_date"]:[])].includes(k))))return fail("Employee update denied");
      const user=payload.task_user_fk?users.find(u=>u.user_id===payload.task_user_fk):task.user;
      if(!user||(!employee&&user.user_role==="ADMIN"))return fail("Invalid assignment");
      const updated={...task,...payload,user,task_status:status,task_progress:progress,task_quantity:quantity,task_revision:(task.task_revision??0)+1,task_completed_at:status==="COMPLETED"?task.task_completed_at||timestamp:null};
      if(status!==task.task_status||progress!==task.task_progress||quantity!==task.task_quantity||payload.note)updated.task_updates=[{task_update_id:"update-"+(++serial),previous_status:task.task_status,new_status:status,previous_progress:task.task_progress,new_progress:progress,previous_quantity:task.task_quantity,new_quantity:quantity,note:payload.note,created_at:timestamp,user:actor},...task.task_updates];
      tasks=tasks.map(t=>t===task?updated:t);return {...ok(updated),...updated};
    }
    if(task&&method==="DELETE"){if(employee||!taskEditable(role,actor.user_id,task))return fail("Delete denied");if(payload.task_revision!==undefined&&payload.task_revision!==(task.task_revision??0))return fail("Task changed. Refresh and retry.");tasks=tasks.filter(t=>t!==task);return {success:true};}
    throw Error("Request outside Tasks preview");
  }
  return {request,actor};
}

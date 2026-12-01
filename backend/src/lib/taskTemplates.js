import {isTaskPriority} from "./tasks.js";
export const MAX_QUANTITY=1000000000;
export function taskInputError(message,status=400){return Object.assign(new Error(message),{status});}
export const isTemplateManager=user=>["ORG_ADMIN","ORG_SUPER_ADMIN"].includes(user?.orgRole)&&Boolean(user.tenantFk);
const starter=(id,name,subject,target,unit,category)=>Object.freeze({template_id:"starter-"+id,name,subject,description:null,category,priority:"NORMAL",due_days:1,target,unit,active:true,builtin:true});
export const STARTER_TEMPLATES=Object.freeze([
  starter("outreach-10","Outreach 10","Send 10 outreach messages",10,"messages","Outreach"),
  starter("outreach-20","Outreach 20","Send 20 outreach messages",20,"messages","Outreach"),
  starter("calls-10","Cold calls 10","Make 10 cold calls",10,"calls","Calls"),
  starter("email-15","Emails 15","Send 15 emails",15,"emails","Outreach"),
  starter("followup-5","Follow-ups 5","Follow up with 5 prospects",5,"follow-ups","Follow-up"),
  starter("research-10","Research 10","Research 10 prospects",10,"prospects","Research"),
]);
function text(value,label,max,required=false){
  if(value==null&&!required)return null;
  if(typeof value!=="string"||value.trim().length>max||required&&!value.trim())throw taskInputError("Invalid "+label+".");
  return value.trim()||null;
}
function integer(value,label,min,max){
  if(typeof value!=="number"||!Number.isInteger(value)||value<min||value>max)throw taskInputError(label+" must be a whole number between "+min+" and "+max+".");
  return value;
}
export function templateData(body){
  const target=body.target==null?null:integer(body.target,"Target",1,MAX_QUANTITY);
  const priority=body.priority??"NORMAL";
  if(!isTaskPriority(priority))throw taskInputError("Invalid priority.");
  if(target===null&&body.unit!=null&&body.unit!=="")throw taskInputError("A unit requires a target.");
  if(body.active!==undefined&&typeof body.active!=="boolean")throw taskInputError("Invalid active state.");
  return {name:text(body.name,"name",191,true),subject:text(body.subject,"subject",191,true),
    description:text(body.description,"description",10000),category:text(body.category,"category",191),priority,
    due_days:body.due_days==null?null:integer(body.due_days,"Deadline days",0,365),
    target,unit:target===null?null:text(body.unit,"unit",191,true),active:body.active??true};
}
export async function resolveTaskTemplate(tx,tenantId,id){
  if(typeof id!=="string"||!id||id.length>191)throw taskInputError("Invalid template.");
  if(id.startsWith("starter-")){
    const starter=STARTER_TEMPLATES.find(t=>t.template_id===id);
    if(!starter)throw taskInputError("Template unavailable.",404);
    return starter;
  }
  // Serialize snapshot creation with edits and deactivation of the template.
  const rows=await tx.$queryRaw`SELECT template_id FROM task_templates WHERE template_id = ${id} AND tenant_fk = ${tenantId} FOR UPDATE`;
  if(!rows.length)throw taskInputError("Template unavailable.",404);
  const template=await tx.task_template.findFirst({where:{template_id:id,tenant_fk:tenantId,active:true}});
  if(!template)throw taskInputError("Template unavailable.",404);
  return template;
}
export function templateSnapshot(template,now=new Date()){
  return {task_template_key:template.template_id,task_template_name:template.name,task_category:template.category,
    task_subject:template.subject,task_description:template.description,task_priority:template.priority,
    task_target:template.target,task_unit:template.unit,task_quantity:template.target==null?null:0,
    task_due_date:template.due_days==null?null:new Date(+now+template.due_days*86400000),
    task_status:"TODO",task_progress:0,task_completed_at:null};
}
export function targetUpdate(existing,body,data){
  if(existing.task_target==null){
    if(body.task_quantity!==undefined)throw taskInputError("This task has no measurable target.");
    return data;
  }
  let quantity=existing.task_quantity??0;
  if(body.task_quantity!==undefined){
    if(!Number.isInteger(body.task_revision)||body.task_revision!==existing.task_revision)throw taskInputError("Task changed. Refresh before updating quantity.",409);
    quantity=integer(body.task_quantity,"Quantity",0,MAX_QUANTITY);
    data.task_quantity=quantity;
  }
  const progress=Math.min(100,Math.floor(quantity*100/existing.task_target));
  if(body.task_progress!==undefined&&Number(body.task_progress)!==progress)throw taskInputError("Progress is calculated from quantity.");
  const status=data.task_status??existing.task_status;
  if(status==="COMPLETED"&&quantity<existing.task_target)throw taskInputError("Reach the target before completing this task. Reopen before reducing a completed task below target.");
  data.task_progress=progress;
  return data;
}

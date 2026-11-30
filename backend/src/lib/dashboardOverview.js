import { canDoAction } from "./modules.js";
import { isEmployee, isPlatformAdmin, getOrgRole } from "./roles.js";
import { canTransition } from "./tasks.js";

const DAY=86400000, OFFSET=330*60000;
const MODULES=["CONTACTS","TASKS","OPPORTUNITIES"];
const dayKey=value=>new Date(new Date(value).getTime()+OFFSET).toISOString().slice(0,10);
const dateLabel=value=>new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",timeZone:"Asia/Kolkata"}).format(new Date(value));
const name=contact=>[contact?.contact_firstname,contact?.contact_lastname].filter(Boolean).join(" ");
export function overviewWindow(now=new Date()){
  const today=dayKey(now);
  const midnight=Date.parse(today+"T00:00:00Z")-OFFSET;
  const start=new Date(midnight-179*DAY), end=new Date(midnight+DAY);
  const daily=Array.from({length:180},(_,i)=>({date:dayKey(start.getTime()+i*DAY),calls:null,pitches:null,completed:null,created:null}));
  return {today,start,end,midnight:new Date(midnight),urgentEnd:new Date(midnight+4*DAY),daily};
}
export function overviewScope(user){
  if(!user?.id||!user.tenantFk||isPlatformAdmin(user))return null;
  const access=Object.fromEntries(MODULES.map(module=>{
    const view=canDoAction(user,module,"VIEW");
    return [module,{view,edit:view&&canDoAction(user,module,"EDIT"),create:view&&canDoAction(user,module,"CREATE")}];
  }));
  return {tenant:user.tenantFk,owner:isEmployee(user)?user.id:null,role:isEmployee(user)?"bde":"admin",access};
}
export function fillMetric(daily,key,rows){
  if(rows===null)return;
  const buckets=new Map(daily.map(row=>[row.date,row]));
  for(const row of daily)row[key]=0;
  for(const row of rows){
    const bucket=buckets.get(row.day);
    const count=Number(row.total);
    if(!bucket||!Number.isSafeInteger(count)||count<0)throw new Error("Invalid dashboard aggregate");
    bucket[key]+=count;
    if(!Number.isSafeInteger(bucket[key]))throw new Error("Dashboard count overflow");
  }
}
export function validTarget(value){return value===null||Number.isInteger(value)&&value>=1&&value<=10000;}
const related=(row,scope)=>row&&row.tenant_fk===scope.tenant;
const accountName=(row,scope)=>related(row,scope)&&row.account_deleted_at===null?row.account_name:null;
const MAX_QUEUE=1000;
export async function loadDashboardOverview(db,user,now=new Date()){
  const scope=overviewScope(user);
  if(!scope)throw Object.assign(new Error("Organization dashboard access required."),{status:403});
  const {tenant,owner,access}=scope;
  const w=overviewWindow(now);
  const own=(key)=>owner?{[key]:owner}:{};
  const callWhere={tenant_fk:tenant,...own("call_user_fk"),call_deleted_at:null};
  const contactWhere={tenant_fk:tenant,...own("contact_owner_fk"),contact_deleted_at:null};
  const oppWhere={tenant_fk:tenant,...own("opportunity_owner_fk")};
  const taskWhere={tenant_fk:tenant,...own("task_user_fk"),task_deleted_at:null};
  const openOpp={...oppWhere,OR:[{opportunity_stage:null},{opportunity_stage:{notIn:["CLOSED_WON","CLOSED_LOST"]}}]};
  const queueWhere={...taskWhere,OR:[
    {task_status:{not:"COMPLETED"},OR:[{task_due_date:{lt:w.end}},{task_priority:"HIGH"}]},
    {task_status:"COMPLETED",task_completed_at:{gte:w.midnight,lt:w.end}}
  ]};
  const accountSelect={tenant_fk:true,account_name:true,account_deleted_at:true};
  const contactSelect={tenant_fk:true,contact_id:true,contact_deleted_at:true,contact_firstname:true,contact_lastname:true,account:{select:accountSelect}};
  const [calls,pitches,completed,created,tasks,pipeline,opportunities,urgent,recentCalls,recentContacts,recentOpps,recentTasks,recentCompleted,preference]=await Promise.all([
    access.CONTACTS.view?db.$queryRaw`SELECT DATE_FORMAT(DATE_ADD(call_created_at, INTERVAL 330 MINUTE), '%Y-%m-%d') AS day, COUNT(*) AS total FROM calls WHERE tenant_fk=${tenant} AND (${owner} IS NULL OR call_user_fk=${owner}) AND call_deleted_at IS NULL AND call_created_at>=${w.start} AND call_created_at<${w.end} GROUP BY day`:null,
    access.OPPORTUNITIES.view?db.$queryRaw`SELECT DATE_FORMAT(DATE_ADD(opportunity_pitched_at, INTERVAL 330 MINUTE), '%Y-%m-%d') AS day, COUNT(*) AS total FROM opportunities WHERE tenant_fk=${tenant} AND (${owner} IS NULL OR opportunity_owner_fk=${owner}) AND opportunity_pitched_at>=${w.start} AND opportunity_pitched_at<${w.end} GROUP BY day`:null,
    access.TASKS.view?db.$queryRaw`SELECT DATE_FORMAT(DATE_ADD(task_completed_at, INTERVAL 330 MINUTE), '%Y-%m-%d') AS day, COUNT(*) AS total FROM tasks WHERE tenant_fk=${tenant} AND (${owner} IS NULL OR task_user_fk=${owner}) AND task_deleted_at IS NULL AND task_status='COMPLETED' AND task_completed_at>=${w.start} AND task_completed_at<${w.end} GROUP BY day`:null,
    access.OPPORTUNITIES.view?db.$queryRaw`SELECT DATE_FORMAT(DATE_ADD(opportunity_created_at, INTERVAL 330 MINUTE), '%Y-%m-%d') AS day, COUNT(*) AS total FROM opportunities WHERE tenant_fk=${tenant} AND (${owner} IS NULL OR opportunity_owner_fk=${owner}) AND opportunity_created_at>=${w.start} AND opportunity_created_at<${w.end} GROUP BY day`:null,
    access.TASKS.view?db.task.findMany({where:queueWhere,take:MAX_QUEUE+1,orderBy:[{task_due_date:"asc"},{task_id:"asc"}],select:{task_id:true,task_subject:true,task_due_date:true,task_priority:true,task_status:true,task_progress:true,task_updated_at:true,user:{select:{tenant_fk:true,user_role:true,user_is_tenant_owner:true}},...(access.CONTACTS.view?{contact:{select:contactSelect}}:{})}}):null,
    access.OPPORTUNITIES.view?db.opportunity.groupBy({by:["opportunity_stage"],where:openOpp,_count:{_all:true}}):null,
    access.OPPORTUNITIES.view?db.opportunity.findMany({where:{...openOpp,opportunity_close_date:{gte:w.midnight}},orderBy:[{opportunity_close_date:"asc"},{opportunity_id:"asc"}],take:5,select:{opportunity_id:true,opportunity_name:true,opportunity_stage:true,opportunity_close_date:true,opportunity_account:{select:accountSelect}}}):null,
    access.OPPORTUNITIES.view?db.opportunity.count({where:{...openOpp,opportunity_close_date:{gte:w.midnight,lt:w.urgentEnd}}}):null,
    access.CONTACTS.view?db.call.findMany({where:callWhere,orderBy:[{call_created_at:"desc"},{call_id:"desc"}],take:5,select:{call_id:true,call_subject:true,call_created_at:true,contact:{select:contactSelect}}}):[],
    access.CONTACTS.view?db.contact.findMany({where:contactWhere,orderBy:[{contact_created_at:"desc"},{contact_id:"desc"}],take:5,select:{contact_id:true,contact_firstname:true,contact_lastname:true,contact_created_at:true}}):[],
    access.OPPORTUNITIES.view?db.opportunity.findMany({where:oppWhere,orderBy:[{opportunity_created_at:"desc"},{opportunity_id:"desc"}],take:5,select:{opportunity_id:true,opportunity_name:true,opportunity_created_at:true}}):[],
    access.TASKS.view?db.task.findMany({where:taskWhere,orderBy:[{task_created_at:"desc"},{task_id:"desc"}],take:5,select:{task_id:true,task_subject:true,task_created_at:true}}):[],
    access.TASKS.view?db.task.findMany({where:{...taskWhere,task_status:"COMPLETED",task_completed_at:{not:null}},orderBy:[{task_completed_at:"desc"},{task_id:"desc"}],take:5,select:{task_id:true,task_subject:true,task_completed_at:true}}):[],
    scope.role==="bde"&&access.CONTACTS.view?db.dashboard_preference.findUnique({where:{tenant_fk_user_fk:{tenant_fk:tenant,user_fk:user.id}},select:{daily_call_target:true}}):null,
  ]);
  if(tasks?.length>MAX_QUEUE)throw Object.assign(new Error("Work queue exceeds the dashboard limit. Open Tasks to review your work."),{status:503});
  for(const [key,rows] of Object.entries({calls,pitches,completed,created}))fillMetric(w.daily,key,rows);
  const canAccount=canDoAction(user,"ACCOUNTS","VIEW");
  const activity=[
    ...recentCalls.map(r=>({id:"call-"+r.call_id,type:"call",title:"Call logged",detail:r.call_subject||"Call",recordId:related(r.contact,scope)&&r.contact.contact_deleted_at===null?r.contact.contact_id:null,occurredAt:r.call_created_at})),
    ...recentContacts.map(r=>({id:"contact-"+r.contact_id,type:"contact",title:"Contact added",detail:name(r)||"Contact",recordId:r.contact_id,occurredAt:r.contact_created_at})),
    ...recentOpps.map(r=>({id:"opportunity-"+r.opportunity_id,type:"opportunity",title:"Opportunity created",detail:r.opportunity_name,recordId:r.opportunity_id,occurredAt:r.opportunity_created_at})),
    ...recentTasks.map(r=>({id:"task-"+r.task_id,type:"task",title:"Task created",detail:r.task_subject||"Task",recordId:r.task_id,occurredAt:r.task_created_at})),
    ...recentCompleted.map(r=>({id:"task-completion-"+r.task_id,type:"task",title:"Task completed",detail:r.task_subject||"Task",recordId:r.task_id,occurredAt:r.task_completed_at})),
  ].sort((a,b)=>new Date(b.occurredAt)-new Date(a.occurredAt)||a.id.localeCompare(b.id)).slice(0,5);
  return {userName:user.name,access,target:preference?.daily_call_target??null,role:scope.role,asOf:w.today,daily:w.daily,urgentCount:urgent,
    tasks:tasks?.map(r=>{
      const done=r.task_status==="COMPLETED";
      const assigned=related(r.user,scope)?r.user:null;
      const canManage=getOrgRole(user)!=="ORG_ADMIN"||!r.user||assigned&&isEmployee(assigned);
      return {id:r.task_id,title:r.task_subject||"Untitled task",account:canAccount&&related(r.contact,scope)&&r.contact.contact_deleted_at===null?accountName(r.contact.account,scope)||"": "",due:r.task_due_date?(dayKey(r.task_due_date)===w.today?"Today":dateLabel(r.task_due_date)):"No due date",priority:r.task_priority==="HIGH"?"High":r.task_priority==="LOW"?"Low":"Normal",overdue:!!r.task_due_date&&!done&&r.task_due_date<w.midnight,done,status:r.task_status,progress:r.task_progress,updatedAt:r.task_updated_at,editable:!!(access.TASKS.edit&&canManage&&(scope.role==="admin"||canTransition(r.task_status,done?"IN_PROGRESS":"COMPLETED")))};
    })??null,
    pipeline:pipeline?.map(r=>({stage:r.opportunity_stage||"UNASSIGNED",count:r._count._all}))??null,
    opportunities:opportunities?.map(r=>({id:r.opportunity_id,title:r.opportunity_name,account:canAccount?accountName(r.opportunity_account,scope)||"":"",stage:r.opportunity_stage||"UNASSIGNED",close:dateLabel(r.opportunity_close_date),closeDate:dayKey(r.opportunity_close_date),urgent:r.opportunity_close_date<w.urgentEnd}))??null,
    activity};
}

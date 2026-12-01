import {taskWorkspaceQuery} from "./taskWorkspace.js";
import {taskInputError,isTemplateManager} from "./taskTemplates.js";

export const isWorkloadManager=isTemplateManager;
export const UNASSIGNED="__unassigned__";
const statuses=["TODO","IN_PROGRESS","BLOCKED","COMPLETED"];
const blank=()=>({total:0,active:0,TODO:0,IN_PROGRESS:0,BLOCKED:0,COMPLETED:0,overdue:0,dueToday:0});
export function workloadPlan(query,tenantId,actor,now=new Date()){
  if(!tenantId)throw taskInputError("Organization context required.",403);
  const search=query.search??"";
  if(typeof search!=="string"||search.length>200)throw taskInputError("Invalid member search.");
  if(query.limit!==undefined&&(!/^\d+$/.test(query.limit)||Number(query.limit)>50))throw taskInputError("Invalid page size.");
  let plan;
  try{plan=taskWorkspaceQuery({page:query.page,limit:query.limit,day_start:query.day_start,day_end:query.day_end},{tenant_fk:tenantId},actor,false,now);}
  catch(error){throw taskInputError(error.message);}
  return {...plan,userWhere:{tenant_fk:tenantId,user_deleted_at:null,...(search.trim()?{user_name:{contains:search.trim()}}:{})}};
}
export function workloadCounts(statusGroups,overdueGroups,todayGroups){
  const map=new Map();
  const entry=id=>{if(!map.has(id))map.set(id,blank());return map.get(id);};
  for(const row of statusGroups){
    if(!statuses.includes(row.task_status))continue;
    const c=entry(row.task_user_fk),n=row._count._all;
    c[row.task_status]+=n;c.total+=n;if(row.task_status!=="COMPLETED")c.active+=n;
  }
  for(const row of overdueGroups)entry(row.task_user_fk).overdue=row._count._all;
  for(const row of todayGroups)entry(row.task_user_fk).dueToday=row._count._all;
  return {forUser:id=>map.get(id)||blank()};
}

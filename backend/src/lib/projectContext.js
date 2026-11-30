import {canDoAction} from "./modules.js";
export const OPEN_PROJECT_OPPORTUNITY_STAGES=["PITCH_DONE","FOLLOW_UP","CONTRACT_OUT"];

// Scope to a single authenticated tenant and the returned live project page.
// Platform-wide sessions intentionally receive unavailable metrics.
export async function loadProjectContext(prisma,projects,user,tenantScope,{context=false}={}){
  if(!projects.length)return projects;
  const tenant=tenantScope?.tenant_fk;
  const allowed=canDoAction(user,"PROJECTS","VIEW");
  const contactsAllowed=allowed&&canDoAction(user,"CONTACTS","VIEW");
  const opportunitiesAllowed=allowed&&canDoAction(user,"OPPORTUNITIES","VIEW");
  const ids=tenant?projects.filter(row=>row.tenant_fk===tenant&&row.project_deleted_at===null).map(row=>row.project_id):[];
  const idSet=new Set(ids);
  const query=(enabled,run)=>enabled&&ids.length?Promise.resolve().then(run):Promise.resolve([]);
  const [contacts,opportunities]=await Promise.allSettled([
    query(contactsAllowed,()=>prisma.contact.groupBy({by:["contact_project_fk"],where:{tenant_fk:tenant,contact_deleted_at:null,contact_project_fk:{in:ids}},_count:{_all:true}})),
    query(opportunitiesAllowed,()=>prisma.opportunity.groupBy({by:["opportunity_project_id","opportunity_stage"],where:{tenant_fk:tenant,opportunity_project_id:{in:ids}},_count:{_all:true}}))
  ]);
  const contactsById=new Map(),allById=new Map(),openById=new Map();
  if(contacts.status==="fulfilled")for(const row of contacts.value)contactsById.set(row.contact_project_fk,row._count._all);
  if(opportunities.status==="fulfilled")for(const row of opportunities.value){
    const id=row.opportunity_project_id,n=row._count._all;
    allById.set(id,(allById.get(id)??0)+n);
    if(OPEN_PROJECT_OPPORTUNITY_STAGES.includes(row.opportunity_stage))openById.set(id,(openById.get(id)??0)+n);
  }
  const metric=(granted,result,map,id)=>!granted?{status:"restricted"}:!idSet.has(id)||result.status!=="fulfilled"?{status:"unavailable"}:{status:"available",count:map.get(id)??0};
  return projects.map(row=>{
    const id=row.project_id,contact=metric(contactsAllowed,contacts,contactsById,id),open=metric(opportunitiesAllowed,opportunities,openById,id),all=metric(opportunitiesAllowed,opportunities,allById,id);
    // Preserve the legacy object's name and total-opportunity meaning; omit denied/unavailable numbers.
    const _count={...(contact.status==="available"?{contacts:contact.count}:{}),...(all.status==="available"?{opportunities:all.count}:{})};
    return {...row,_count,...(context?{relationshipContext:{contacts:contact,openOpportunities:open}}:{})};
  });
}

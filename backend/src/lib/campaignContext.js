import {canDoAction} from "./modules.js";
export const OPEN_CAMPAIGN_OPPORTUNITY_STAGES=["PITCH_DONE","FOLLOW_UP","CONTRACT_OUT"];

// Scope to a single authenticated tenant and the returned live campaign page.
// Platform-wide sessions intentionally receive unavailable metrics.
export async function loadCampaignContext(prisma,campaigns,user,tenantScope,{context=false}={}){
  if(!campaigns.length)return campaigns;
  const tenant=tenantScope?.tenant_fk;
  const allowed=canDoAction(user,"CAMPAIGNS","VIEW");
  const contactsAllowed=allowed&&canDoAction(user,"CONTACTS","VIEW");
  const opportunitiesAllowed=allowed&&canDoAction(user,"OPPORTUNITIES","VIEW");
  const ids=tenant?campaigns.filter(row=>row.tenant_fk===tenant&&row.campaign_deleted_at===null).map(row=>row.campaign_id):[];
  const idSet=new Set(ids);
  const query=(enabled,run)=>enabled&&ids.length?Promise.resolve().then(run):Promise.resolve([]);
  const [contacts,opportunities]=await Promise.allSettled([
    query(contactsAllowed,()=>prisma.contact.groupBy({by:["contact_campaign_fk"],where:{tenant_fk:tenant,contact_deleted_at:null,contact_campaign_fk:{in:ids}},_count:{_all:true}})),
    query(opportunitiesAllowed,()=>prisma.opportunity.groupBy({by:["opportunity_campaign_id","opportunity_stage"],where:{tenant_fk:tenant,opportunity_campaign_id:{in:ids}},_count:{_all:true}}))
  ]);
  const contactsById=new Map(),allById=new Map(),openById=new Map();
  if(contacts.status==="fulfilled")for(const row of contacts.value)contactsById.set(row.contact_campaign_fk,row._count._all);
  if(opportunities.status==="fulfilled")for(const row of opportunities.value){
    const id=row.opportunity_campaign_id,n=row._count._all;
    allById.set(id,(allById.get(id)??0)+n);
    if(OPEN_CAMPAIGN_OPPORTUNITY_STAGES.includes(row.opportunity_stage))openById.set(id,(openById.get(id)??0)+n);
  }
  const metric=(granted,result,map,id)=>!granted?{status:"restricted"}:!idSet.has(id)||result.status!=="fulfilled"?{status:"unavailable"}:{status:"available",count:map.get(id)??0};
  return campaigns.map(row=>{
    const id=row.campaign_id,contact=metric(contactsAllowed,contacts,contactsById,id),open=metric(opportunitiesAllowed,opportunities,openById,id),all=metric(opportunitiesAllowed,opportunities,allById,id);
    // Preserve the legacy object's name and total-opportunity meaning; omit denied/unavailable numbers.
    const _count={...(contact.status==="available"?{contacts:contact.count}:{}),...(all.status==="available"?{opportunities:all.count}:{})};
    return {...row,_count,...(context?{relationshipContext:{contacts:contact,openOpportunities:open}}:{})};
  });
}

 // A direct detail request has already authorized the live parent. Always use
 // its own tenant, even for platform administrators, and omit denied collections.
export async function loadCampaignDetailContext(prisma,campaign,user){
  const {campaign_id:id,tenant_fk:tenant}=campaign;
  const allowed=canDoAction(user,"CAMPAIGNS","VIEW");
  const contactsAllowed=allowed&&canDoAction(user,"CONTACTS","VIEW");
  const opportunitiesAllowed=allowed&&canDoAction(user,"OPPORTUNITIES","VIEW");
  const [contacts,opportunities]=await Promise.all([
    contactsAllowed?prisma.contact.findMany({where:{tenant_fk:tenant,contact_campaign_fk:id,contact_deleted_at:null},select:{contact_id:true,contact_firstname:true,contact_lastname:true,contact_professional_email:true,contact_call_status:true},orderBy:[{contact_created_at:"desc"},{contact_id:"asc"}]}):null,
    opportunitiesAllowed?prisma.opportunity.findMany({where:{tenant_fk:tenant,opportunity_campaign_id:id},select:{opportunity_id:true,opportunity_name:true,opportunity_stage:true,opportunity_close_date:true},orderBy:[{opportunity_created_at:"desc"},{opportunity_id:"asc"}]}):null
  ]);
  const _count={...(contacts!==null?{contacts:contacts.length}:{}),...(opportunities!==null?{opportunities:opportunities.length}:{})};
  return {...campaign,_count,...(contacts!==null?{contacts}:{}),...(opportunities!==null?{opportunities}:{}),relationshipContext:{
    contacts:contacts===null?{status:"restricted"}:{status:"available",count:contacts.length},
    openOpportunities:opportunities===null?{status:"restricted"}:{status:"available",count:opportunities.filter(row=>OPEN_CAMPAIGN_OPPORTUNITY_STAGES.includes(row.opportunity_stage)).length}
  }};
}

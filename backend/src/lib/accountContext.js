import {canDoAction} from "./modules.js";

// Tenant-local page aggregates; unauthorized modules never issue queries.
export const OPEN_ACCOUNT_OPPORTUNITY_STAGES=["PITCH_DONE","FOLLOW_UP","CONTRACT_OUT"];
export async function loadAccountContext(prisma,accounts,user,tenantScope){
  if(!accounts.length)return accounts;
  const tenant=tenantScope?.tenant_fk;
  const available=Boolean(tenant)&&canDoAction(user,"ACCOUNTS","VIEW");
  const contactsAllowed=canDoAction(user,"CONTACTS","VIEW");
  const opportunitiesAllowed=canDoAction(user,"OPPORTUNITIES","VIEW");
  const ids=accounts.map(row=>row.account_id);
  const ownerIds=[...new Set(accounts.map(row=>row.account_owner_fk).filter(Boolean))];
  const [owners,contacts,opportunities]=await Promise.allSettled([
    available?Promise.resolve().then(()=>prisma.user.findMany({where:{tenant_fk:tenant,user_id:{in:ownerIds}},select:{user_id:true,user_name:true}})):Promise.resolve([]),
    available&&contactsAllowed?Promise.resolve().then(()=>prisma.contact.groupBy({by:["contact_account_fk"],where:{tenant_fk:tenant,contact_deleted_at:null,contact_account_fk:{in:ids}},_count:{_all:true}})):Promise.resolve([]),
    available&&opportunitiesAllowed?Promise.resolve().then(()=>prisma.opportunity.groupBy({by:["opportunity_account_fk"],where:{tenant_fk:tenant,opportunity_account_fk:{in:ids},opportunity_stage:{in:OPEN_ACCOUNT_OPPORTUNITY_STAGES}},_count:{_all:true}})):Promise.resolve([])
  ]);
  const names=new Map(owners.status==="fulfilled"?owners.value.map(row=>[row.user_id,row.user_name]):[]);
  const countMap=(result,key)=>new Map(result.status==="fulfilled"?result.value.map(row=>[row[key],row._count._all]):[]);
  const contactCounts=countMap(contacts,"contact_account_fk"),opportunityCounts=countMap(opportunities,"opportunity_account_fk");
  const metric=(allowed,result,map,id)=>!allowed?{status:"restricted"}:!available||result.status!=="fulfilled"?{status:"unavailable"}:{status:"available",count:map.get(id)??0};
  return accounts.map(row=>({...row,relationshipContext:{
    ownerName:available?names.get(row.account_owner_fk)||null:null,
    contacts:metric(contactsAllowed,contacts,contactCounts,row.account_id),
    openOpportunities:metric(opportunitiesAllowed,opportunities,opportunityCounts,row.account_id)
  }}));
}

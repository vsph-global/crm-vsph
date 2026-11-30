// An optional owner must belong to the campaign's tenant, including platform writes.
export async function resolveCampaignOwner(db,tenantFk,value){
  if(value===undefined||value===null||value==="")return {ok:true,owner:null};
  if(typeof value!=="string"||!value.trim())return {ok:false};
  const owner=await db.user.findFirst({where:{user_id:value,tenant_fk:tenantFk,user_role:{not:"SUPER_ADMIN"}},select:{user_id:true}});
  return owner?{ok:true,owner:owner.user_id}:{ok:false};
}

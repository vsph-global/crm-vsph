// Bounded, additive contact discovery. Identity and tenant scope come from auth, never query parameters.
export const relationshipStages = ["NEW","CONTACTED","QUALIFIED","DISQUALIFIED","CUSTOMER"];
export const callStatuses = ["RINGING","PITCH_DONE","NOT_INTERESTED","NOT_RELEVANT","LEFT_ORGANIZATION","NOT_AVAILABLE","CONNECTED","NOT_CONNECTED","WRONG_NUMBER","DNC"];
const sorts = {
  created_desc: [{contact_created_at:"desc"}],
  created_asc: [{contact_created_at:"asc"}],
  name_asc: [{contact_firstname:"asc"},{contact_lastname:"asc"}],
  name_desc: [{contact_firstname:"desc"},{contact_lastname:"desc"}],
  updated_desc: [{contact_updated_at:"desc"}],
};
export class ContactQueryError extends Error {}
function invalid(key) { throw new ContactQueryError("Invalid "+key+" parameter."); }
function keys(query,allowed) {
  for (const key of Object.keys(query)) if (!allowed.includes(key)) invalid(key);
}
function string(query,key,max=191) {
  const value=query[key];
  if(value===undefined)return "";
  if(typeof value!=="string"||value.length>max)invalid(key);
  return value.trim();
}
function positive(query,key,fallback,max) {
  if(query[key]===undefined)return fallback;
  const value=string(query,key,16);
  if(!/^\d+$/.test(value)||!Number.isSafeInteger(Number(value))||Number(value)<1||Number(value)>max)invalid(key);
  return Number(value);
}
function enumValue(query,key,values) {
  const value=string(query,key);
  if(value&&!values.includes(value)&&value!=="unset")invalid(key);
  return value;
}
export function buildContactListQuery(query,tenantScope,userId) {
  keys(query,["page","limit","search","owner","relationshipStage","callStatus","account","sort","outreach","followup"]);
  const outreach=string(query,"outreach"),followup=string(query,"followup");
  if(outreach&&outreach!=="1")invalid("outreach");
  if(followup&&followup!=="due")invalid("followup");
  const page=positive(query,"page",1,1000000),limit=positive(query,"limit",20,1000);
  const skip=(page-1)*limit;
  if(skip>1000000)invalid("page");
  const search=string(query,"search",200), owner=string(query,"owner"), account=string(query,"account");
  const stage=enumValue(query,"relationshipStage",relationshipStages),call=enumValue(query,"callStatus",callStatuses);
  const sort=string(query,"sort")||"created_desc";
  if(!Object.hasOwn(sorts,sort))invalid("sort");
  const where={...tenantScope,contact_deleted_at:null};
  if(search)where.OR=[
    {contact_firstname:{contains:search}},{contact_lastname:{contains:search}},
    {contact_code:{contains:search}},{contact_professional_email:{contains:search}},
    {account:{account_name:{contains:search}}},
  ];
  if(owner==="unset")where.contact_owner_fk=null;
  else if(owner==="me"){if(!userId)invalid("owner");where.contact_owner_fk=userId;}
  else if(owner){where.contact_owner_fk=owner;where.contact_owner={is:tenantScope};}
  if(account==="unset")where.contact_account_fk=null;
  else if(account){where.contact_account_fk=account;where.account={is:tenantScope};}
  if(stage)where.contact_relationship_stage=stage==="unset"?null:stage;
  if(call)where.contact_call_status=call==="unset"?null:call;
  return {page,limit,skip,where,orderBy:[...sorts[sort],{contact_id:"asc"}],outreach:outreach==="1",followup};
}
export function buildContactFilterOptions(query,tenantScope) {
  keys(query,["kind","search"]);
  const kind=string(query,"kind"),search=string(query,"search",200);
  if(!["owner","account"].includes(kind))invalid("kind");
  const owner=kind==="owner";
  const id=owner?"user_id":"account_id",label=owner?"user_name":"account_name";
  const relation=owner?"user_owned_contacts":"account_contacts";
  return {model:owner?"user":"account",id,label,args:{
    where:{...tenantScope,[relation]:{some:{...tenantScope,contact_deleted_at:null}},...(search?{[label]:{contains:search}}:{})},
    select:{[id]:true,[label]:true},orderBy:[{[label]:"asc"},{[id]:"asc"}],take:51,
  }};
}

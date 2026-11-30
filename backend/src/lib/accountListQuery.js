// Account discovery is additive; tenant scope and personal identity come from auth.
const types=["CUSTOMER","PROSPECT","PARTNER","RESELLER","DISTRIBUTOR","COMPETITER"];
const statuses=["ACTIVE","INACTIVE"];
const sorts={created_desc:{account_created_at:"desc"},created_asc:{account_created_at:"asc"},name_asc:{account_name:"asc"},name_desc:{account_name:"desc"},updated_desc:{account_updated_at:"desc"}};
export class AccountQueryError extends Error {}
function invalid(key){throw new AccountQueryError("Invalid "+key+" parameter.");}
function scalar(query,key,max=191){
  const value=query[key];
  if(value===undefined)return "";
  if(typeof value!=="string"||value.length>max)invalid(key);
  return value.trim();
}
function positive(query,key,fallback,max){
  if(query[key]===undefined)return fallback;
  const value=scalar(query,key,16),number=Number(value);
  if(!/^\d+$/.test(value)||!Number.isSafeInteger(number)||number<1||number>max)invalid(key);
  return number;
}
export function buildAccountListQuery(query,tenantScope,userId){
  // Preserve the legacy endpoint's treatment of unknown parameters; never apply browser tenant IDs.
  const page=positive(query,"page",1,1000000),limit=positive(query,"limit",50,1000),skip=(page-1)*limit;
  if(skip>1000000)invalid("page");
  const context=scalar(query,"context");
  if(context&&context!=="1")invalid("context");
  const search=scalar(query,"search",200),owner=scalar(query,"owner"),industry=scalar(query,"industry");
  const status=scalar(query,"status");
  let type=scalar(query,"type");
  if(type==="COMPETITOR")type="COMPETITER";
  if(type&&type!=="unset"&&!types.includes(type))invalid("type");
  if(status&&!statuses.includes(status))invalid("status");
  const sort=scalar(query,"sort")||"created_desc";
  if(!Object.hasOwn(sorts,sort))invalid("sort");
  const where={...tenantScope,account_deleted_at:null};
  if(search)where.OR=[
    {account_name:{contains:search}},{account_code:{contains:search}},
    {industry:{is:{...tenantScope,industry_name:{contains:search}}}},
    {account_city:{contains:search}},{account_country:{contains:search}},
    {AND:[{OR:[{account_city:null},{account_city:""}]},{account_billing_address:{some:{billing_city:{contains:search}}}}]},
    {AND:[{OR:[{account_country:null},{account_country:""}]},{account_billing_address:{some:{billing_country:{contains:search}}}}]},
  ];
  if(owner==="me"){if(!userId)invalid("owner");where.account_owner_fk=userId;}
  else if(owner){where.account_owner_fk=owner;where.owner={is:tenantScope};}
  if(industry==="unset")where.account_industry_fk=null;
  else if(industry){where.account_industry_fk=industry;where.industry={is:tenantScope};}
  if(type)where.account_type=type==="unset"?null:type;
  if(status)where.account_account_status=status;
  return {page,limit,skip,where,orderBy:[sorts[sort],{account_id:"asc"}],context:context==="1"};
}
export function buildAccountFilterOptions(query,tenantScope){
  for(const key of Object.keys(query))if(!["kind","search"].includes(key))invalid(key);
  const kind=scalar(query,"kind"),search=scalar(query,"search",200);
  if(!["owner","industry"].includes(kind))invalid("kind");
  const owner=kind==="owner",id=owner?"user_id":"industry_id",label=owner?"user_name":"industry_name",relation=owner?"user_accounts":"accounts";
  return {model:owner?"user":"industry",id,label,args:{
    where:{...tenantScope,[relation]:{some:{...tenantScope,account_deleted_at:null}},...(search?{[label]:{contains:search}}:{})},
    select:{[id]:true,[label]:true},orderBy:[{[label]:"asc"},{[id]:"asc"}],take:51,
  }};
}

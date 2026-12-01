// Authenticated scope and identity are never taken from query parameters.
const sorts={created_desc:{campaign_created_at:"desc"},created_asc:{campaign_created_at:"asc"},name_asc:{campaign_name:"asc"},name_desc:{campaign_name:"desc"},updated_desc:{campaign_updated_at:"desc"}};
export class CampaignQueryError extends Error {}
function invalid(key){throw new CampaignQueryError("Invalid "+key+" parameter.");}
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
function day(query,key){
  const value=scalar(query,key,10);
  if(!value)return null;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<"1000-01-01"||value>"9999-12-30")invalid(key);
  const date=new Date(value+"T00:00:00.000Z");
  if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)invalid(key);
  return date;
}
export function buildCampaignListQuery(query,scope,userId){
  const page=positive(query,"page",1,1000000),limit=positive(query,"limit",20,1000),skip=(page-1)*limit;
  if(skip>1000000)invalid("page");
  const discovery=scalar(query,"discovery");
  if(discovery&&discovery!=="1")invalid("discovery");
  const search=scalar(query,"search",200),owner=scalar(query,"owner"),sort=scalar(query,"sort")||"created_desc";
  if(!Object.hasOwn(sorts,sort))invalid("sort");
  const from=day(query,"dateFrom"),to=day(query,"dateTo");
  if(from&&to&&from>to)invalid("creation date range");
  const scoped=typeof scope.tenant_fk==="string"&&Boolean(scope.tenant_fk);
  const where={...scope,campaign_deleted_at:null};
  const ownerScope={...scope,user_role:{not:"SUPER_ADMIN"}};
  if(search){
    where.OR=[{campaign_name:{contains:search}}];
    if(discovery==="1"&&scoped)where.OR.push({user:{is:{...ownerScope,user_name:{contains:search}}}});
  }
  if(owner==="me"){if(!userId)invalid("owner");where.campaign_user_fk=userId;if(scoped)where.user={is:ownerScope};}
  else if(owner==="unset")where.campaign_user_fk=null;
  else if(owner){if(!scoped)invalid("owner");where.campaign_user_fk=owner;where.user={is:ownerScope};}
  if(from||to)where.campaign_created_at={...(from?{gte:from}:{}),...(to?{lt:new Date(to.getTime()+86400000)}:{})};
  return {page,limit,skip,where,orderBy:[sorts[sort],{campaign_id:"asc"}],discovery:discovery==="1"};
}
export function buildCampaignOwnerOptions(query,scope){
  for(const key of Object.keys(query))if(key!=="search")invalid(key);
  if(typeof scope.tenant_fk!=="string"||!scope.tenant_fk)invalid("tenant scope");
  const search=scalar(query,"search",200);
  return {where:{...scope,user_role:{not:"SUPER_ADMIN"},user_campaigns:{some:{...scope,campaign_deleted_at:null}},...(search?{user_name:{contains:search}}:{})},select:{user_id:true,user_name:true},orderBy:[{user_name:"asc"},{user_id:"asc"}],take:51};
}
export function projectCampaignOwner(row){
  const {user,...campaign}=row;
  return {...campaign,user:user&&user.tenant_fk===campaign.tenant_fk&&user.user_role!=="SUPER_ADMIN"?{user_name:user.user_name}:null};
}

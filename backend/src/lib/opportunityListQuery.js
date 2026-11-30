// Additive discovery contract. Authentication supplies scope and personal identity.
const stages=["PITCH_DONE","FOLLOW_UP","CONTRACT_OUT","CLOSED_WON","CLOSED_LOST"];
const sorts={created_desc:{opportunity_created_at:"desc"},created_asc:{opportunity_created_at:"asc"},name_asc:{opportunity_name:"asc"},name_desc:{opportunity_name:"desc"},updated_desc:{opportunity_updated_at:"desc"},close_asc:{opportunity_close_date:"asc"},close_desc:{opportunity_close_date:"desc"}};
export class OpportunityQueryError extends Error {}
function invalid(key){throw new OpportunityQueryError("Invalid "+key+" parameter.");}
function scalar(query,key,max=191){
  const value=query[key];
  if(value===undefined)return "";
  if(typeof value!=="string"||value.length>max)invalid(key);
  return value.trim();
}
function positive(query,key,fallback,max){
  if(query[key]===undefined)return fallback;
  const value=scalar(query,key,16),n=Number(value);
  if(!/^\d+$/.test(value)||!Number.isSafeInteger(n)||n<1||n>max)invalid(key);
  return n;
}
function day(query,key){
  const value=scalar(query,key,10);
  if(!value)return null;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<"1000-01-01"||value>"9999-12-30")invalid(key);
  const date=new Date(value+"T00:00:00.000Z");
  if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)invalid(key);
  return date;
}
export function buildOpportunityListQuery(query,scope,userId,{canViewAccounts=false}={}){
  const page=positive(query,"page",1,1000000),limit=positive(query,"limit",20,1000),skip=(page-1)*limit;
  if(skip>1000000)invalid("page");
  const discovery=scalar(query,"discovery");
  if(discovery&&discovery!=="1")invalid("discovery");
  const search=scalar(query,"search",200),stage=scalar(query,"stage"),owner=scalar(query,"owner"),account=scalar(query,"account");
  const sort=scalar(query,"sort")||"created_desc";
  if(!Object.hasOwn(sorts,sort))invalid("sort");
  if(stage&&stage!=="unset"&&!stages.includes(stage))invalid("stage");
  const from=day(query,"closeFrom"),to=day(query,"closeTo");
  if(from&&to&&from>to)invalid("close date range");
  const where={...scope};
  const scoped=typeof scope.tenant_fk==="string"&&Boolean(scope.tenant_fk);
  if(search){
    where.OR=[{opportunity_name:{contains:search}}];
    if(discovery==="1"&&scoped){
      where.OR.push({opportunity_owner:{is:{...scope,user_name:{contains:search}}}});
      if(canViewAccounts)where.OR.push({opportunity_account:{is:{...scope,account_deleted_at:null,account_name:{contains:search}}}});
    }
  }
  if(stage)where.opportunity_stage=stage==="unset"?null:stage;
  if(owner==="me"){if(!userId)invalid("owner");where.opportunity_owner_fk=userId;}
  else if(owner){if(!scoped)invalid("owner");where.opportunity_owner_fk=owner;where.opportunity_owner={is:scope};}
  if(account){
    if(!canViewAccounts||!scoped)invalid("account");
    if(account==="unset")where.opportunity_account_fk=null;
    else {where.opportunity_account_fk=account;where.opportunity_account={is:{...scope,account_deleted_at:null}};}
  }
  if(from||to)where.opportunity_close_date={...(from?{gte:from}:{}),...(to?{lt:new Date(to.getTime()+86400000)}:{})};
  return {page,limit,skip,where,orderBy:[sorts[sort],{opportunity_id:"asc"}],discovery:discovery==="1"};
}
export function buildOpportunityFilterOptions(query,scope,{canViewAccounts=false}={}){
  for(const key of Object.keys(query))if(!["kind","search"].includes(key))invalid(key);
  const kind=scalar(query,"kind"),search=scalar(query,"search",200);
  if(!["owner","account"].includes(kind))invalid("kind");
  if(typeof scope.tenant_fk!=="string"||!scope.tenant_fk)invalid("tenant scope");
  if(kind==="account"&&!canViewAccounts)invalid("account");
  const owner=kind==="owner",id=owner?"user_id":"account_id",label=owner?"user_name":"account_name";
  return {model:owner?"user":"account",id,label,args:{
    where:{...scope,...(owner?{}:{account_deleted_at:null}),opportunities:{some:scope},...(search?{[label]:{contains:search}}:{})},
    select:{[id]:true,[label]:true},orderBy:[{[label]:"asc"},{[id]:"asc"}],take:51,
  }};
}

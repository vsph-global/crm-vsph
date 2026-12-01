export const EMAIL_HISTORY_STATUSES=["SENDING","SENT","FAILED"];
export class EmailHistoryQueryError extends Error {}
const invalid=key=>{throw new EmailHistoryQueryError("Invalid "+key+" parameter.");};
function scalar(query,key,max=200){
  if(query[key]===undefined)return "";
  if(typeof query[key]!=="string"||query[key].length>max)invalid(key);
  return query[key].trim();
}
function positive(query,key,defaultValue,max){
  if(query[key]===undefined)return defaultValue;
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
export const emailHistorySenderSelect={user_name:true,tenant_fk:true,user_role:true,user_deleted_at:true};
export const emailHistorySummarySelect={campaign_email_id:true,tenant_fk:true,sender_email:true,sender:{select:emailHistorySenderSelect},template_name:true,subject:true,status:true,recipient_count:true,sent_count:true,failed_count:true,created_at:true,sent_at:true};
export function buildEmailHistoryQuery(query,scope){
  const page=positive(query,"page",1,1000000),limit=positive(query,"limit",20,100),skip=(page-1)*limit;
  if(skip>1000000)invalid("page");
  const search=scalar(query,"search"),sender=scalar(query,"sender"),status=scalar(query,"status",20),summary=scalar(query,"summary",1);
  if(status&&!EMAIL_HISTORY_STATUSES.includes(status))invalid("status");
  if(summary&&summary!=="1")invalid("summary");
  const from=day(query,"dateFrom"),to=day(query,"dateTo");
  if(from&&to&&from>to)invalid("date range");
  const where={...scope};
  if(search)where.subject={contains:search};
  if(sender){
    where.OR=[{sender_email:{contains:sender}}];
    if(typeof scope.tenant_fk==="string"&&scope.tenant_fk)where.OR.push({sender:{is:{tenant_fk:scope.tenant_fk,user_role:{not:"SUPER_ADMIN"},user_deleted_at:null,user_name:{contains:sender}}}});
  }
  if(status)where.status=status;
  if(from||to)where.created_at={...(from?{gte:from}:{}),...(to?{lt:new Date(to.getTime()+86400000)}:{})};
  return {page,limit,skip,where,orderBy:[{created_at:"desc"},{campaign_email_id:"asc"}],summary:summary==="1"};
}
export function projectEmailHistorySender(row){
  const {sender,...email}=row;
  return {...email,sender:sender&&sender.tenant_fk===row.tenant_fk&&sender.user_role!=="SUPER_ADMIN"&&!sender.user_deleted_at?{user_name:sender.user_name}:null};
}

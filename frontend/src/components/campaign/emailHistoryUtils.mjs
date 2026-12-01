export const EMAIL_HISTORY_LIMIT=20;
export const EMAIL_HISTORY_STATUSES=["SENDING","SENT","FAILED"];
export const EMPTY_EMAIL_FILTERS={sender:"",status:"",dateFrom:"",dateTo:""};
export function emailHistoryDate(value){
  if(!value)return "Not set";
  const date=new Date(value);
  return Number.isFinite(date.getTime())?new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone:"UTC"}).format(date)+" UTC":"Not set";
}
export function emailHistoryCount(value){return Number.isSafeInteger(value)&&value>=0?String(value):"Unavailable";}
export function emailHistoryStatus(value){
  return ({SENDING:"Sending",SENT:"Sent",FAILED:"Failed",PENDING:"Pending"})[value]||"Unknown";
}
export function emailHistoryQuery(page,search,filters){
  return new URLSearchParams({page:String(page),limit:String(EMAIL_HISTORY_LIMIT),summary:"1",...(search.trim()?{search:search.trim()}:{}),...Object.fromEntries(Object.entries(filters).filter(([,value])=>value.trim()).map(([key,value])=>[key,value.trim()]))}).toString();
}
export function validateEmailHistoryPage(response){
  const total=response?.pagination?.totalRecords;
  if(!response?.success||!Array.isArray(response.data)||!Number.isSafeInteger(total)||total<0||response.data.some(row=>!row||typeof row.campaign_email_id!=="string"||!row.campaign_email_id))throw Error("Invalid email history response");
  return {data:response.data,total};
}
export const emailHistoryColumns=[
  {label:"Subject",value:r=>r.subject||"No subject"},
  {label:"Sender",value:r=>r.sender?.user_name||r.sender_email||"Unavailable"},
  {label:"Sender email",value:r=>r.sender_email||"Unavailable"},
  {label:"Template",value:r=>r.template_name||"Not set"},
  {label:"Recipients",value:r=>emailHistoryCount(r.recipient_count)},
  {label:"Sent",value:r=>emailHistoryCount(r.sent_count)},
  {label:"Failed",value:r=>emailHistoryCount(r.failed_count)},
  {label:"Status",value:r=>emailHistoryStatus(r.status)},
  {label:"Created (UTC)",value:r=>emailHistoryDate(r.created_at)}
];

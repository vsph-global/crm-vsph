export const STAGES = Object.freeze({PITCH_DONE:"Pitch done",FOLLOW_UP:"Follow up",CONTRACT_OUT:"Contract out",CLOSED_WON:"Closed won",CLOSED_LOST:"Closed lost"});
export function stageLabel(value){return Object.hasOwn(STAGES,value)?STAGES[value]:"Not set";}
export function closeDateLabel(value){
  if(!value)return "Not set";
  const date=new Date(value);
  return Number.isNaN(date.getTime())?"Not set":new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(date);
}
export function visibleOpportunitySelection(ids,rows){
  const visible=new Set(rows.map(row=>row.opportunity_id));
  return [...new Set(ids)].filter(id=>visible.has(id));
}
export async function deleteOpportunityIds(ids,remove){
  const deleted=[],failed=[];
  for(const id of new Set(ids)){
    try{const result=await remove(id);(result?.success===true&&result.deletedCount===1?deleted:failed).push(id);}
    catch{failed.push(id);}
  }
  return {deleted,failed};
}
export function validOpportunityList(response){
  return response?.success===true&&Array.isArray(response.data)&&Number.isSafeInteger(response.pagination?.totalRecords)&&response.pagination.totalRecords>=0&&response.data.every(row=>row&&typeof row.opportunity_id==="string"&&row.opportunity_id.length>0);
}

// Keep Decimal(18,2) strings intact; Number would lose precision above 2^53.
export function opportunityAmountLabel(amount,currency){
  if(amount===null||amount===undefined||amount==="")return "Not set";
  const code=typeof currency==="string"?currency.trim().toUpperCase():"";
  const match=/^(\d{1,16})(?:\.(\d{1,2}))?$/.exec(String(amount));
  if(!match||!(/^[A-Z]{3}$/).test(code))return "Not set";
  return code+" "+match[1].replace(/\B(?=(\d{3})+(?!\d))/g,",")+"."+(match[2]||"").padEnd(2,"0");
}
export function opportunityCloseContext(value,stage,now=new Date()){
  if(!["PITCH_DONE","FOLLOW_UP","CONTRACT_OUT"].includes(stage)||!value)return null;
  const date=new Date(value),today=new Date(now);
  if(!Number.isFinite(date.getTime())||!Number.isFinite(today.getTime()))return null;
  const day=d=>Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate());
  const days=(day(date)-day(today))/86400000;
  if(days<0)return {kind:"overdue",label:"Overdue · "+Math.abs(days)+"d"};
  if(days===0)return {kind:"today",label:"Due today"};
  if(days<=7)return {kind:"soon",label:"Due in "+days+"d"};
  return null;
}
export function opportunityContactName(contact){
  return [contact?.contact_firstname,contact?.contact_lastname].filter(Boolean).join(" ").trim();
}

export function opportunityExportColumns({canViewAccounts=false,canViewContacts=false}={}){
  return [
    {label:"Opportunity",value:row=>row.opportunity_name},
    {label:"Stage",value:row=>stageLabel(row.opportunity_stage)},
    {label:"Deal value (currency)",value:row=>opportunityAmountLabel(row.opportunity_value,row.opportunity_currency)},
    {label:"Close date (UTC)",value:row=>closeDateLabel(row.opportunity_close_date)},
    {label:"Owner",value:row=>row.opportunity_owner?.user_name||""},
    {label:"Account",value:row=>canViewAccounts?row.opportunity_account?.account_name||"":""},
    {label:"Contact",value:row=>canViewContacts?opportunityContactName(row.opportunity_contact):""},
    {label:"Next step",value:row=>row.opportunity_next_step||""},
  ];
}
export function opportunitiesForExport(rows,selection){
  const selected=new Set(visibleOpportunitySelection(selection,rows));
  return selected.size?rows.filter(row=>selected.has(row.opportunity_id)):rows;
}

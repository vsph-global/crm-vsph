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
    try{const result=await remove(id);(result?.success===true?deleted:failed).push(id);}
    catch{failed.push(id);}
  }
  return {deleted,failed};
}
export function validOpportunityList(response){
  return response?.success===true&&Array.isArray(response.data)&&Number.isSafeInteger(response.pagination?.totalRecords)&&response.pagination.totalRecords>=0&&response.data.every(row=>row&&typeof row.opportunity_id==="string"&&row.opportunity_id.length>0);
}

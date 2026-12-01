export function campaignDateLabel(value) {
  if (!value) return "Not set";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Not set";
  return new Intl.DateTimeFormat("en-GB", {day:"2-digit",month:"short",year:"numeric",timeZone:"UTC"}).format(date);
}
export function visibleCampaignSelection(ids, rows) {
  const visible = new Set(rows.map(row => row.campaign_id));
  return [...new Set(ids)].filter(id => visible.has(id));
}
export function validateCampaignPage(response) {
  const total = response?.pagination?.totalRecords;
  if (!response?.success || !Array.isArray(response.data) || !Number.isSafeInteger(total) || total < 0 || response.data.some(row=>!row || typeof row.campaign_id!=="string" || !row.campaign_id)) throw Error("Invalid campaign response");
  return {data:response.data,total};
}
// Export the visible selection or the current page; never fetch additional rows.
export function campaignsForExport(rows,ids){
  const chosen=new Set(visibleCampaignSelection(ids,rows));
  return chosen.size?rows.filter(row=>chosen.has(row.campaign_id)):rows;
}
export function campaignExportColumns({contacts=false,opportunities=false}={}){
  return [
    {label:"Name",value:row=>row.campaign_name||"Unnamed campaign"},
    {label:"Owner",value:row=>row.user?.user_name||"Unassigned"},
    {label:"Created",value:row=>campaignDateLabel(row.campaign_created_at)},
    ...(contacts?[{label:"Contacts",value:row=>campaignMetricLabel(row.relationshipContext?.contacts)}]:[]),
    ...(opportunities?[{label:"Open opportunities",value:row=>campaignMetricLabel(row.relationshipContext?.openOpportunities)}]:[])
  ];
}
// Sequential writes preserve per-record authorization and avoid request bursts.
// Only an exact server receipt confirms a deletion.
export async function deleteCampaignIds(ids,remove){
  const deleted=[],failed=[];
  for(const id of new Set(ids)){
    try{
      const response=await remove(id);
      (response?.success===true&&response.deletedCount===1?deleted:failed).push(id);
    }catch{failed.push(id);}
  }
  return {deleted,failed};
}

// Missing and denied values are never inferred to be zero.
export function campaignMetricLabel(metric){
  if(metric?.status==="restricted")return "Restricted";
  return metric?.status==="available"&&Number.isSafeInteger(metric.count)&&metric.count>=0?metric.count.toLocaleString():"Unavailable";
}
export function campaignDetailCountLabel(value,allowed){
  if(!allowed)return "Restricted";
  return Number.isSafeInteger(value)&&value>=0?value.toLocaleString():"Unavailable";
}

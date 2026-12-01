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
// Preserve the existing per-ID DELETE contract; do not infer affected counts.
export async function deleteCampaignIds(ids, remove) {
  const results = await Promise.allSettled([...new Set(ids)].map(id=>Promise.resolve().then(()=>remove(id))));
  return results.length>0 && results.every(result=>result.status==="fulfilled"&&result.value?.success===true);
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

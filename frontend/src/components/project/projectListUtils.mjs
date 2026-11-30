// Pure Project list helpers; no mutation or tenant policy.
const labels={INBOUND:"Inbound",OUTBOUND:"Outbound",ACTIVE:"Active",INACTIVE:"Inactive"};
export function projectLabel(value){return labels[value]||"Not set";}
export function projectDateLabel(value){
  if(!value)return "Not set";
  const date=new Date(value);
  return Number.isFinite(date.getTime())?new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(date):"Not set";
}
export function visibleProjectSelection(ids,rows){
  const visible=new Set(rows.map(row=>row.project_id));
  return [...new Set(ids)].filter(id=>visible.has(id));
}

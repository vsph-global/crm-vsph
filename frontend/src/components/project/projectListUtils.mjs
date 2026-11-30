// Pure Project list helpers; no mutation or tenant policy.
const labels={INBOUND:"Inbound",OUTBOUND:"Outbound",ACTIVE:"Active",INACTIVE:"Inactive"};
export function projectLabel(value){return Object.hasOwn(labels,value)?labels[value]:"Not set";}
export function projectDateLabel(value){
  if(!value)return "Not set";
  const date=new Date(value);
  return Number.isFinite(date.getTime())?new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(date):"Not set";
}
export function visibleProjectSelection(ids,rows){
  const visible=new Set(rows.map(row=>row.project_id));
  return [...new Set(ids)].filter(id=>visible.has(id));
}

export function projectsForExport(rows,ids){
  const selected=new Set(visibleProjectSelection(ids,rows));
  return selected.size?rows.filter(row=>selected.has(row.project_id)):rows;
}
export async function deleteProjectIds(ids,remove){
  const deleted=[],failed=[];
  for(const id of new Set(ids)){
    try{
      const response=await remove(id);
      (response?.success&&response.deletedCount===1?deleted:failed).push(id);
    }catch{failed.push(id);}
  }
  return {deleted,failed};
}

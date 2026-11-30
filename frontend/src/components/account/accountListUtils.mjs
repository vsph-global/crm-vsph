const text = value => String(value ?? '').trim();
export function accountTypeLabel(value) {
  const labels = { CUSTOMER:'Customer', PROSPECT:'Prospect', PARTNER:'Partner', RESELLER:'Reseller', DISTRIBUTOR:'Distributor', COMPETITER:'Competitor', COMPETITOR:'Competitor' };
  return Object.hasOwn(labels,value) ? labels[value] : 'Not set';
}
export function accountStatusLabel(value) {
  return value === 'ACTIVE' ? 'Active' : value === 'INACTIVE' ? 'Inactive' : 'Not set';
}
export function accountLocation(account) {
  return [...new Set([text(account.account_city),text(account.account_country)].filter(Boolean))].join(', ') || 'Not set';
}
export function accountInitials(name) {
  return text(name).split(/\s+/).slice(0,2).map(word=>Array.from(word)[0] || '').join('').toUpperCase() || '?';
}

export function visibleAccountSelection(ids,rows){
  const visible=new Set(rows.map(row=>row.account_id));
  return [...new Set(ids)].filter(id=>visible.has(id));
}
export function accountsForExport(rows,ids){
  const selected=new Set(visibleAccountSelection(ids,rows));
  return selected.size?rows.filter(row=>selected.has(row.account_id)):rows;
}
// Each request is bounded to one visible ID; count=0 is not a confirmed deletion.
export async function deleteAccountIds(ids,remove){
  const deleted=[],failed=[];
  for(const id of new Set(ids)){
    try{
      const response=await remove(id);
      (response?.success&&response.deletedCount===1?deleted:failed).push(id);
    }catch{failed.push(id);}
  }
  return {deleted,failed};
}

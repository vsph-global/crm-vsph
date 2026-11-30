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

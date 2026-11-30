export function contactAccountOptions(accounts, query, selectedId) {
  const normalized = query.trim().toLowerCase();
  const matches = accounts.filter(account => account.id === selectedId || account.name.toLowerCase().includes(normalized));
  if (selectedId && !accounts.some(account => account.id === selectedId)) {
    return [{id:selectedId,name:'Current account'}, ...matches];
  }
  return matches;
}

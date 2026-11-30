export function contactAccountOptions(accounts, query, selectedId) {
  const normalized = query.trim().toLowerCase();
  const matches = accounts.filter(account => account.id === selectedId || account.name.toLowerCase().includes(normalized));
  if (selectedId && !accounts.some(account => account.id === selectedId)) {
    return [{id:selectedId,name:'Current account'}, ...matches];
  }
  return matches;
}

export function newContactDraft(defaults, accountId = '') {
  return {...defaults, contact_account_fk:accountId || ''};
}

export function contactDraftSummary(draft, accounts) {
  const clean = value => typeof value === 'string' ? value.trim() : '';
  const first = clean(draft.contact_firstname);
  const last = clean(draft.contact_lastname);
  const account = accounts.find(item => item.id === draft.contact_account_fk);
  return {
    name:[first,clean(draft.contact_middlename),last].filter(Boolean).join(' '),
    designation:clean(draft.contact_designation) || clean(draft.contact_title),
    account:account?.name || (draft.contact_account_fk ? 'Current account' : ''),
    email:clean(draft.contact_professional_email) || clean(draft.contact_personal_email),
    phone:clean(draft.contact_mobile) || clean(draft.contact_phone),
    requiredCount:Number(Boolean(first)) + Number(Boolean(last)),
  };
}

// Pure listing presentation and pagination helpers; no policy decisions.
export function contactInitials(contact) {
  return [contact?.contact_firstname, contact?.contact_lastname]
    .map(value => Array.from(String(value ?? "").trim())[0] || "")
    .join("").toUpperCase() || "?";
}

export function pageRange(page, limit, total) {
  return { first: total ? Math.min((page - 1) * limit + 1, total) : 0,
    last: Math.min(page * limit, total), pages: Math.max(1, Math.ceil(total / limit)) };
}

export function visibleSelection(ids, contacts) {
  const visible = new Set(contacts.map(contact => contact.contact_id));
  return ids.filter(id => visible.has(id));
}

export function relationshipLabel(value) {
  const labels = { NEW: "New", CONTACTED: "Contacted", QUALIFIED: "Qualified",
    CUSTOMER: "Customer", DISQUALIFIED: "Disqualified" };
  return labels[value] || "Not set";
}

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
  return [...new Set(ids)].filter(id => visible.has(id));
}

export function relationshipLabel(value) {
  const labels = { NEW: "New", CONTACTED: "Contacted", QUALIFIED: "Qualified",
    CUSTOMER: "Customer", DISQUALIFIED: "Disqualified" };
  return labels[value] || "Not set";
}


// CSV values are text, not executable spreadsheet formulas. The CSV writer
// separately quotes every cell and escapes embedded double quotes.
export function safeSpreadsheetValue(value) {
  const text=String(value??"");
  if(["\t","\r","\n"].includes(text[0])||/^[\s\p{Cf}]*[=+\-@＝＋－＠]/u.test(text))return "'"+text;
  return text;
}
export function contactsForExport(contacts,selection) {
  const selected=new Set(visibleSelection(selection,contacts));
  return selected.size?contacts.filter(c=>selected.has(c.contact_id)):contacts;
}

// Sequential writes preserve the existing per-record authorization boundary.
// A failed record never prevents the remaining records from being attempted.
export async function deleteContactIds(ids,remove) {
  const deleted=[],failed=[];
  for(const id of new Set(ids)){
    try{
      const response=await remove(id);
      (response?.success?deleted:failed).push(id);
    }catch{failed.push(id);}
  }
  return {deleted,failed};
}


export function followupDateLabel(date, due, now = new Date()) {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime()) || !(now instanceof Date) || !Number.isFinite(now.getTime())) return null;
  const day = value => Date.UTC(value.getFullYear(), value.getMonth(), value.getDate());
  const days = Math.round((day(date) - day(now)) / 86400000);
  if (due) {
    if (days < 0) return Math.abs(days) + (days === -1 ? " day overdue" : " days overdue");
    return days === 0 ? "Due today" : "Due";
  }
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days > 1) return "Due in " + days + " days";
  // A stale/differing client clock must not manufacture an overdue status.
  return "Scheduled";
}

import { useState, useEffect, useRef, useCallback, useId } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ContactSkeleton, Tooltip } from "../components/contact/ContactMotion.jsx";
import { createPortal } from "react-dom";
import { Plus, Search, Eye, Edit2, Trash2, Users, Download, MoreHorizontal, Copy, Check, ChevronLeft, ChevronRight, X, AlertCircle, Clock } from "lucide-react";
import { api } from "../utils/api";
import { exportCsv } from "../utils/csv";
import AddContactModal from "../components/modals/AddContactModal";
import ConDetailView from "../components/ConDetailView";
import { canDoAction } from "../utils/modules";
import { contactName, humanize } from "../components/contact/contactWorkspaceUtils.js";
import { contactInitials, pageRange, visibleSelection, relationshipLabel, safeSpreadsheetValue, contactsForExport, deleteContactIds, followupDateLabel } from "../components/contact/contactListUtils.js";
import toast from "react-hot-toast";
import ContactListFilters from "../components/contact/ContactListFilters.jsx";
import "./contactsList.css";

const LIMIT = 20;
const EMPTY_FILTERS = {owner:"",relationshipStage:"",callStatus:"",account:"",followup:""};
const contactEmail = contact => contact.contact_professional_email || contact.contact_personal_email;
const exportColumns = [
  { label: "Code", value: row => row.contact_code },
  { label: "First name", value: row => row.contact_firstname },
  { label: "Last name", value: row => row.contact_lastname },
  { label: "Account", value: row => row.account?.account_name },
  { label: "Email", value: contactEmail },
  { label: "Owner", value: row => row.contact_owner?.user_name },
].map(column=>({...column,value:row=>safeSpreadsheetValue(column.value(row))}));

function OutreachSummary({outreach,showTasks}) {
  const parse=value=>{
    const date=value?new Date(value):null;
    return date&&Number.isFinite(date.getTime())?date:null;
  };
  const today=new Date();
  const short=date=>new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",...(date.getFullYear()!==today.getFullYear()?{year:"numeric"}:{})}).format(date);
  const last=outreach?.status==="available"?parse(outreach.lastInteractionAt):null;
  const follow=outreach?.followup;
  const next=follow?.status==="available"?parse(follow.dueAt):null;
  const relative=next?followupDateLabel(next,follow.due,today):null;
  const full=[showTasks&&next?"Next: "+next.toLocaleString():null,last?"Last contact: "+last.toLocaleString():null].filter(Boolean).join(" · ");
  const content=<div className="cl-outreach" tabIndex={full?0:undefined}>
    {showTasks&&<div className="cl-outreach-next"><span className="cl-outreach-value" data-due={next&&follow.due?"true":undefined}>
      {next?<>{follow.due&&<Clock size={12} aria-hidden="true"/>}{relative}</>:<span className="cl-outreach-label">{follow?.status==="available"?"Not scheduled":"Follow-up unavailable"}</span>}
    </span></div>}
    <div className="cl-outreach-history">{showTasks&&next&&<span className="cl-outreach-date">Due <time dateTime={next.toISOString()}>{short(next)}</time><span aria-hidden="true"> · </span></span>}<span>Last: {last?<time dateTime={last.toISOString()}>{short(last)}</time>:outreach?.status==="available"?"Not recorded":"Unavailable"}</span></div>
  </div>;
  return full?<Tooltip text={full}>{content}</Tooltip>:content;
}

function SelectionCheckbox({ checked, mixed = false, label, onChange, disabled }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = mixed; }, [mixed]);
  return <label className="cl-checkbox-target" title={label}><input ref={ref} type="checkbox" className="cl-checkbox" aria-label={label} checked={checked} disabled={disabled} onChange={onChange}/></label>;
}

function RowActions({ contact, canEdit, canDelete, disabled, onView, onEdit, onDelete }) {
  const trigger = useRef(null), menu = useRef(null);
  const id = useId();
  const [position, setPosition] = useState(null);
  const open = Boolean(position);
  const close = useCallback((restore = false) => {
    setPosition(null);
    if (restore) trigger.current?.focus();
  }, []);
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector("button")?.focus();
    const outside = event => {
      if (!menu.current?.contains(event.target) && !trigger.current?.contains(event.target)) close();
    };
    const key = event => {
      if (event.key === "Escape") { event.preventDefault(); close(true); }
    };
    const resize = () => close(true);
    const scroll = event => { if (!menu.current?.contains(event.target)) close(); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", scroll, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", scroll, true);
    };
  }, [open, close]);
  const run = action => { close(true); action(); };
  const toggle = () => {
    if (open) { close(true); return; }
    const rect = trigger.current.getBoundingClientRect();
    const width = Math.min(220, window.innerWidth - 16);
    const height = 48 * (1 + Number(Boolean(contactEmail(contact))) + Number(canEdit) + Number(canDelete)) + 12;
    const below = window.innerHeight - rect.bottom;
    const above = rect.top;
    const top = below >= height || below >= above ? Math.min(rect.bottom + 4, window.innerHeight - 8) : Math.max(8, rect.top - height - 4);
    setPosition({ left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)), top, width, maxHeight: Math.max(44, window.innerHeight - top - 8) });
  };
  return <>
    <button ref={trigger} type="button" className="cl-icon cl-row-menu-trigger" disabled={disabled} aria-label={"Actions for " + contactName(contact)} aria-expanded={open} aria-controls={open ? id : undefined} onClick={toggle}><MoreHorizontal size={19} aria-hidden="true"/></button>
    {open && createPortal(<div id={id} ref={menu} className="cl-menu" style={position} role="group" aria-label={"Actions for " + contactName(contact)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== trigger.current) close(); }}>
      <button type="button" onClick={() => run(onView)}><Eye size={16} aria-hidden="true"/> View contact</button>
      {canEdit && <button type="button" onClick={() => run(onEdit)}><Edit2 size={16} aria-hidden="true"/> Edit contact</button>}
      {contactEmail(contact) && <button type="button" onClick={() => run(async () => {
        try { await navigator.clipboard.writeText(contactEmail(contact)); toast.success("Email copied"); }
        catch { toast.error("Could not copy email"); }
      })}><Copy size={16} aria-hidden="true"/> Copy email</button>}
      {canDelete && <button type="button" className="cl-menu-danger" onClick={() => run(onDelete)}><Trash2 size={16} aria-hidden="true"/> Delete contact</button>}
    </div>, document.body)}
  </>;
}

function EmailCell({ email }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!email) return <span className="cl-muted">Not provided</span>;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1400);
      toast.success("Email copied");
    } catch { toast.error("Could not copy email"); }
  };
  return <div className="cl-email"><span className="cl-truncate">{email}</span><Tooltip text={email}><button type="button" className="cl-icon cl-copy" data-copied={copied} onClick={copy} aria-label={copied ? "Email copied" : "Copy email for " + email}><span className="cl-copy-stack"><Copy size={15} className="cl-copy-original"/><Check size={15} className="cl-copy-check"/></span></button></Tooltip></div>;
}

export default function Contacts() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filters,setFilters]=useState(EMPTY_FILTERS);
  const [filterLabels,setFilterLabels]=useState({});
  const [sort,setSort]=useState("created_desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [selection, setSelection] = useState([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [contactToEdit, setContactToEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const deleteLock=useRef(false);
  const [searchParams] = useSearchParams();
  const navigate=useNavigate();
  const {contactCode}=useParams();
  const legacyId=searchParams.get("contact_id");
  const lookup=contactCode?"code:"+contactCode:legacyId?"id:"+legacyId:"";
  const [resolution,setResolution]=useState(null);
  const [lookupAttempt,setLookupAttempt]=useState(0);
  const canCreate = canDoAction("CONTACTS", "CREATE");
  const canEdit = canDoAction("CONTACTS", "EDIT");
  const canDelete = canDoAction("CONTACTS", "DELETE");
  const canSelect = canDoAction("CONTACTS", "VIEW");
  const canViewTasks=canDoAction("TASKS","VIEW");
  const query = searchTerm.trim();
  const requestParams=new URLSearchParams({page:String(currentPage),limit:String(LIMIT),outreach:"1"});
  if(query)requestParams.set("search",query);
  for(const [field,value] of Object.entries(filters))if(value)requestParams.set(field,value);
  if(sort!=="created_desc")requestParams.set("sort",sort);
  const requestQuery=requestParams.toString();
  const filtered=Object.values(filters).some(Boolean);
  const key = JSON.stringify([requestQuery, revision]);
  const current = result?.key === key ? result : null;
  const loading = !current;
  const error = current?.error;
  const contactsData = current?.data || [];
  // A list refresh after a successful write must not unmount the open detail workspace.
  const listedContact=result?.data?.find(c=>contactCode?c.contact_code===contactCode:legacyId&&c.contact_id===legacyId);
  const lookupError=resolution?.lookup===lookup?resolution.error:"";
  const resolvedContact=lookupError?null:listedContact||(resolution?.lookup===lookup?resolution.contact:null);
  const viewContactId=resolvedContact?.contact_id;
  const totalRecords = current?.total || 0;
  const selected = canSelect ? visibleSelection(selection, contactsData) : [];
  const range = pageRange(currentPage, LIMIT, totalRecords);
  const allSelected = contactsData.length > 0 && selected.length === contactsData.length;
  const refresh = useCallback(() => { setSelection([]); setRevision(value => value + 1); }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const response = await api.get("/api/contacts?" + requestQuery);
        if (!active) return;
        if (!response?.success || !Array.isArray(response.data) || !Number.isInteger(response.pagination?.totalRecords) || response.pagination.totalRecords < 0) throw new Error("Invalid contacts response");
        const total = response.pagination.totalRecords;
        const lastPage = Math.max(1, Math.ceil(total / LIMIT));
        if (currentPage > lastPage) { setSelection([]); setCurrentPage(lastPage); return; }
        setResult({ key, data: response.data, total });
      } catch {
        if (active) setResult({ key, error: "Could not load contacts. Check your connection and try again." });
      }
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [key, requestQuery, currentPage]);

  useEffect(()=>{
    if(!lookup)return;
    let active=true;
    const endpoint=contactCode?"/api/contacts/by-code/"+encodeURIComponent(contactCode):"/api/contacts/"+encodeURIComponent(legacyId);
    api.get(endpoint).then(response=>{
      if(!response?.success||!response.data?.contact_id||!response.data?.contact_code){
        const error=new Error("Contact not found.");error.status=404;throw error;
      }
      if(active)setResolution({lookup,contact:response.data});
    }).catch(error=>{
      if(active)setResolution({lookup,error:error.status===404?"Contact not found.":"Could not load contact."});
    });
    return()=>{active=false;};
  },[lookup,contactCode,legacyId,lookupAttempt]);
  const contactDestination=id=>{
    const next=new URLSearchParams(searchParams);
    next.delete("contact_id");next.delete("contact_view");
    const record=contactsData.find(c=>c.contact_id===id);
    const pathname=record?.contact_code?"/v2/contacts/"+encodeURIComponent(record.contact_code):"/v2/contacts";
    if(id&&!record?.contact_code)next.set("contact_id",id);
    return {pathname,search:next.toString()};
  };
  const setViewContactId=id=>navigate(contactDestination(id),{replace:!id});
  const changeSearch = value => { setSelection([]); setCurrentPage(1); setSearchTerm(value); };
  const changePage = page => { setSelection([]); setCurrentPage(page); };
  const changeFilter=(field,value,label="")=>{setSelection([]);setCurrentPage(1);setFilters(prev=>({...prev,[field]:value}));setFilterLabels(prev=>({...prev,[field]:label}));};
  const changeSort=value=>{setSelection([]);setCurrentPage(1);setSort(value);};
  const resetFilters=()=>{setSelection([]);setCurrentPage(1);setFilters(EMPTY_FILTERS);setFilterLabels({});};
  const newContact = () => { if (!canCreate || busy) return; setContactToEdit(null); setIsAddModalOpen(true); };
  const editContact = async contact => {
    if (!canEdit || busy) return;
    setBusy(true);
    try {
      const response = await api.get("/api/contacts/" + encodeURIComponent(contact.contact_id));
      if (!response?.success || response.data?.contact_id !== contact.contact_id) throw new Error("Could not load contact");
      setContactToEdit(response.data);
      setIsAddModalOpen(true);
    } catch { toast.error("Could not load the contact for editing"); }
    finally { setBusy(false); }
  };
  const deleteContacts = async ids => {
    const targets=visibleSelection(ids,contactsData);
    if(!canDelete||busy||deleteLock.current||!targets.length)return;
    const message=targets.length===1
      ?"Delete "+contactName(contactsData.find(c=>c.contact_id===targets[0]))+"?"
      :"Delete "+targets.length+" selected contacts on this page?";
    if(!window.confirm(message))return;
    deleteLock.current=true;setBusy(true);
    try{
      const {deleted,failed}=await deleteContactIds(targets,id=>api.delete("/api/contacts/"+encodeURIComponent(id)));
      // Keep failed selections on the current page for an explicit retry.
      setSelection(previous=>visibleSelection(previous,contactsData).filter(id=>!deleted.includes(id)));
      setRevision(value=>value+1);
      if(failed.length)toast.error(deleted.length+" deleted; "+failed.length+" could not be deleted");
      else toast.success(deleted.length===1?"Contact deleted":"Contacts deleted");
    }finally{deleteLock.current=false;setBusy(false);}
  };

  if(legacyId&&!contactCode&&resolvedContact?.contact_code){
    const next=new URLSearchParams(searchParams);next.delete("contact_id");
    return <Navigate replace to={{pathname:"/v2/contacts/"+encodeURIComponent(resolvedContact.contact_code),search:next.toString()}}/>;
  }
  if(lookup&&!viewContactId)return <section className="cw-workspace p-6 text-vsph-navy">
    <button type="button" className="text-vsph-core-blue underline" onClick={()=>setViewContactId(null)}>Back to contacts</button>
    {lookupError?<div role="alert" className="mt-4">{lookupError} <button type="button" className="underline ml-2" onClick={()=>{setResolution(null);setLookupAttempt(v=>v+1);}}>Retry</button></div>:<ContactSkeleton view={searchParams.get("contact_view")==="opportunities"?"opportunities":"activity"}/>}
  </section>;
  if (viewContactId) {
    const index = contactsData.findIndex(contact => contact.contact_id === viewContactId);
    const neighbors = !loading && index >= 0 ? { previous: contactsData[index - 1]?.contact_id, next: contactsData[index + 1]?.contact_id, position: index + 1, total: contactsData.length } : null;
    return <ConDetailView key={viewContactId} isOpen onClose={() => setViewContactId(null)} contactId={viewContactId} onChanged={refresh} neighbors={neighbors} onNavigate={setViewContactId}/>;
  }

  const columns = canSelect ? 9 : 8;
  return <section className="cl-page" aria-labelledby="cl-heading">
    <header className="cl-header">
      <div><div className="cl-heading-line"><h1 id="cl-heading">Contacts</h1>{!loading && !error && <span className="cl-count">{totalRecords.toLocaleString()}</span>}</div></div>
      <div className="cl-header-actions">
        {canSelect&&<button type="button" className="cl-button" disabled={loading || Boolean(error) || !contactsData.length || busy} onClick={() => exportCsv(selected.length?"contacts-selected.csv":"contacts-page-"+currentPage+".csv", contactsForExport(contactsData,selected), exportColumns)} title={selected.length?"Export "+selected.length+" selected contacts from this page":"Export the current page only"}><Download size={17} aria-hidden="true"/> {selected.length?"Export selected":"Export page"}</button>}
        {canCreate && <button type="button" className="cl-button cl-primary" disabled={busy} onClick={newContact}><Plus size={18} aria-hidden="true"/> New contact</button>}
      </div>
    </header>
    <div className="cl-panel">
      <ContactListFilters canViewTasks={canViewTasks} filters={filters} labels={filterLabels} sort={sort} onFilter={changeFilter} onSort={changeSort} onReset={resetFilters} disabled={busy} searchControl={<div className="cl-search"><Search size={18} aria-hidden="true"/><input type="search" maxLength={200} disabled={busy} aria-label="Search contacts" placeholder="Search contacts…" value={searchTerm} onChange={event => changeSearch(event.target.value)}/>{searchTerm && <button type="button" className="cl-icon" aria-label="Clear search" disabled={busy} onClick={() => changeSearch("")}><X size={16}/></button>}</div>}/>
      {selected.length>0&&<div className="cl-selection-bar"><div className="cl-toolbar-right">{selected.length > 0 ? <><span className="cl-selection-count" role="status">{selected.length} selected</span><button type="button" className="cl-button" onClick={() => setSelection([])} disabled={busy}>Clear</button>{canDelete&&<button type="button" className="cl-button cl-danger" disabled={busy} onClick={() => deleteContacts(selected)}><Trash2 size={16}/> Delete selected</button>}</> : null}</div></div>}
      <div className="cl-table-wrap" aria-busy={loading}>
        <table className="cl-table" data-selectable={canSelect} role="table" aria-label="Contacts">
          <colgroup>{canSelect && <col className="cl-col-check"/>}<col className="cl-col-name"/><col className="cl-col-account"/><col className="cl-col-email"/><col className="cl-col-stage"/><col className="cl-col-owner"/><col className="cl-col-call"/><col className="cl-col-outreach"/><col className="cl-col-actions"/></colgroup>
          <thead role="rowgroup"><tr role="row">{canSelect && <th scope="col" role="columnheader" className="cl-check-heading"><SelectionCheckbox label="Select all contacts on this page" checked={allSelected} mixed={selected.length > 0 && !allSelected} disabled={loading || busy || !contactsData.length} onChange={() => setSelection(allSelected ? [] : contactsData.map(c => c.contact_id))}/><span className="cl-mobile-select-label" aria-hidden="true">Select page</span></th>}<th scope="col" role="columnheader">Contact</th><th scope="col" role="columnheader">Account</th><th scope="col" role="columnheader">Email</th><th scope="col" role="columnheader">Relationship</th><th scope="col" role="columnheader">Owner</th><th scope="col" role="columnheader">Call status</th><th scope="col" role="columnheader">Outreach</th><th scope="col" role="columnheader" className="cl-actions-heading">Actions</th></tr></thead>
          <tbody role="rowgroup" className={!loading&&!error?"cl-results-ready":undefined}>
            {loading ? <tr role="row" className="cl-state-row"><td role="cell" colSpan={columns}><div className="cl-skeleton" role="status"><span className="cl-sr">Loading contacts…</span>{Array.from({ length: 5 }, (_, i) => <div key={i} className="cl-skeleton-line" aria-hidden="true"><i/><span/><span/><span/></div>)}</div></td></tr> :
              error ? <tr role="row" className="cl-state-row"><td role="cell" colSpan={columns}><div className="cl-state" role="alert"><AlertCircle size={25}/><strong>Unable to load contacts</strong><p>{error}</p><button type="button" className="cl-button" onClick={refresh}>Retry</button></div></td></tr> :
              !contactsData.length ? <tr role="row" className="cl-state-row"><td role="cell" colSpan={columns}><div className="cl-state"><Users size={28}/><strong>{query || filtered ? "No matching contacts" : "No contacts yet"}</strong><p>{query || filtered ? "Try another search or clear your filters." : "Create a contact to start managing customer relationships."}</p>{query || filtered ? <button type="button" className="cl-button" onClick={() => {changeSearch("");resetFilters();}}>Clear search and filters</button> : canCreate && <button type="button" className="cl-button cl-primary" onClick={newContact}><Plus size={16}/> New contact</button>}</div></td></tr> :
              contactsData.map(contact => {
                const id = contact.contact_id, name = contactName(contact), stage = relationshipLabel(contact.contact_relationship_stage);
                const isSelected = selected.includes(id);
                return <tr role="row" key={id} data-selected={isSelected}>
                  {canSelect && <td role="cell" className="cl-select-cell"><SelectionCheckbox checked={isSelected} label={"Select " + name} disabled={busy} onChange={() => setSelection(isSelected ? selected.filter(value => value !== id) : [...selected, id])}/></td>}
                  <td role="cell" className="cl-identity-cell"><div className="cl-identity"><span className="cl-avatar" aria-hidden="true">{contactInitials(contact)}</span><div className="cl-identity-text"><Tooltip text={name}><Link className="cl-name cl-truncate" to={contactDestination(id)} aria-disabled={busy || undefined} onClick={event => { if (busy) event.preventDefault(); }}>{name}</Link></Tooltip><span className="cl-meta cl-contact-meta">{contact.contact_code&&<span className="cl-contact-code">{contact.contact_code}</span>}{contact.contact_designation&&<span className="cl-truncate cl-designation" title={contact.contact_designation}>{contact.contact_designation}</span>}{!contact.contact_code&&!contact.contact_designation&&<span>Not provided</span>}</span></div></div></td>
                  <td role="cell" className="cl-data-cell"><span className="cl-mobile-label" aria-hidden="true">Account</span>{contact.account?.account_name && contact.contact_account_fk ? <Tooltip text={contact.account.account_name}><Link className="cl-truncate cl-link" to={"/v2/accounts?account_id=" + encodeURIComponent(contact.contact_account_fk)}>{contact.account.account_name}</Link></Tooltip> : <span className="cl-muted">{contact.account?.account_name || "Not linked"}</span>}</td>
                  <td role="cell" className="cl-data-cell"><span className="cl-mobile-label" aria-hidden="true">Email</span><EmailCell email={contactEmail(contact)}/></td>
                  <td role="cell" className="cl-data-cell"><span className="cl-mobile-label" aria-hidden="true">Relationship</span><span className="cl-stage" data-stage={contact.contact_relationship_stage || "unset"}><i aria-hidden="true"/>{stage}</span></td>
                  <td role="cell" className="cl-data-cell"><span className="cl-mobile-label" aria-hidden="true">Owner</span><span className="cl-truncate" title={contact.contact_owner?.user_name}>{contact.contact_owner?.user_name || "Unassigned"}</span></td>
                  <td role="cell" className="cl-data-cell"><span className="cl-mobile-label" aria-hidden="true">Call status</span><span className="cl-call" title="Recorded call status">{humanize(contact.contact_call_status, "Not set")}</span></td>
                  <td role="cell" className="cl-data-cell cl-outreach-cell"><span className="cl-mobile-label" aria-hidden="true">Outreach</span><OutreachSummary outreach={contact.outreach} showTasks={canViewTasks}/></td>
                  <td role="cell" className="cl-actions-cell"><RowActions contact={contact} canEdit={canEdit} canDelete={canDelete} disabled={busy} onView={() => setViewContactId(id)} onEdit={() => editContact(contact)} onDelete={() => deleteContacts([id])}/></td>
                </tr>;
              })}
          </tbody>
        </table>
      </div>
      <footer className="cl-footer">
        <span className="cl-muted" aria-live="polite">{loading ? "Loading contacts…" : error ? "Contacts unavailable" : "Showing " + range.first + "–" + range.last + " of " + totalRecords.toLocaleString() + " contacts"}</span>
        <div className="cl-pagination"><button type="button" className="cl-icon" disabled={loading || Boolean(error) || busy || currentPage <= 1} aria-label="Previous page" onClick={() => changePage(currentPage - 1)}><ChevronLeft size={18}/></button><span>Page {currentPage}{!loading && !error ? " of " + range.pages : ""}</span><button type="button" className="cl-icon" disabled={loading || Boolean(error) || busy || currentPage >= range.pages} aria-label="Next page" onClick={() => changePage(currentPage + 1)}><ChevronRight size={18}/></button></div>
      </footer>
    </div>
    <AddContactModal isOpen={isAddModalOpen} onClose={() => { setIsAddModalOpen(false); setContactToEdit(null); }} onSuccess={refresh} contactToEdit={contactToEdit}/>
  </section>;
}

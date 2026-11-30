import { useState, useEffect, useRef, useCallback, useId } from "react";
import { useSearchParams } from "react-router-dom";
import { createPortal } from "react-dom";
import { Search, Edit2, Trash2, Briefcase, Plus, Eye, MoreHorizontal, ChevronLeft, ChevronRight, X, AlertCircle } from "lucide-react";
import { api } from "../utils/api";
import ContactExport from "../components/contact/ContactExport.jsx";
import AddAccountModal from "../components/modals/AddAccountModal";
import AccountDetailView from "../components/AccDetailView";
import { canDoAction } from "../utils/modules";
import { pageRange } from "../components/contact/contactListUtils.js";
import { accountTypeLabel, accountStatusLabel, accountLocation, accountInitials, visibleAccountSelection, accountsForExport, deleteAccountIds } from "../components/account/accountListUtils.mjs";
import toast from "react-hot-toast";
import "./contactsList.css";
import "./accountsList.css";
import AccountListFilters from "../components/account/AccountListFilters.jsx";

const LIMIT = 20;
const EMPTY_FILTERS={status:"",type:"",industry:"",owner:""};
const exportColumns = [
  { label:"Code",value:row=>row.account_code },
  { label:"Name",value:row=>row.account_name },
  { label:"Type",value:row=>accountTypeLabel(row.account_type) },
  { label:"Industry",value:row=>row.account_industry||row.industry?.industry_name },
  { label:"City",value:row=>row.account_city },
  { label:"Country",value:row=>row.account_country },
  { label:"Owner",value:row=>row.relationshipContext?.ownerName },
  { label:"Status",value:row=>row.account_account_status },
  { label:"Employees",value:row=>row.account_employees_size },
];
function SelectionCheckbox({ checked, mixed = false, label, onChange, disabled }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = mixed; }, [mixed]);
  return <label className="cl-checkbox-target" title={label}><input ref={ref} type="checkbox" className="cl-checkbox" aria-label={label} checked={checked} disabled={disabled} onChange={onChange}/></label>;
}

function RowActions({ account, canEdit, canDelete, disabled, onView, onEdit, onDelete }) {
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
    const height = 48 * (1 + Number(canEdit) + Number(canDelete)) + 12;
    const below = window.innerHeight - rect.bottom;
    const above = rect.top;
    const top = below >= height || below >= above ? Math.min(rect.bottom + 4, window.innerHeight - 8) : Math.max(8, rect.top - height - 4);
    setPosition({ left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)), top, width, maxHeight: Math.max(44, window.innerHeight - top - 8) });
  };
  return <>
    <button ref={trigger} type="button" className="cl-icon cl-row-menu-trigger" disabled={disabled} aria-label={"Actions for " + (account.account_name || "Unnamed account")} aria-expanded={open} aria-controls={open ? id : undefined} onClick={toggle}><MoreHorizontal size={19} aria-hidden="true"/></button>
    {open && createPortal(<div id={id} ref={menu} className="cl-menu" style={position} role="group" aria-label={"Actions for " + (account.account_name || "Unnamed account")}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== trigger.current) close(); }}>
      <button type="button" onClick={() => run(onView)}><Eye size={16} aria-hidden="true"/> View account</button>
      {canEdit && <button type="button" onClick={() => run(onEdit)}><Edit2 size={16} aria-hidden="true"/> Edit account</button>}
      {canDelete && <button type="button" className="cl-menu-danger" onClick={() => run(onDelete)}><Trash2 size={16} aria-hidden="true"/> Delete account</button>}
    </div>, document.body)}
  </>;
}

function Cell({ label, children }) {
  return <td role="cell" className="cl-data-cell"><span className="cl-mobile-label" aria-hidden="true">{label}</span>{children}</td>;
}

function RelationshipCount({label,metric}){
  if(metric?.status==="restricted")return null;
  const count=metric?.status==="available"&&Number.isSafeInteger(metric.count)&&metric.count>=0?metric.count:null;
  return <div className="al-relationship"><span>{label}</span><strong aria-label={label+": "+(count===null?"Unavailable":String(count))}>{count===null?"—":count.toLocaleString()}</strong></div>;
}

export default function Accounts() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filters,setFilters]=useState(EMPTY_FILTERS);
  const [filterLabels,setFilterLabels]=useState({});
  const [sort,setSort]=useState("created_desc");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [selection, setSelection] = useState([]);
  const [busy, setBusy] = useState(false);
  const deleteLock=useRef(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [accountToEdit, setAccountToEdit] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const viewAccountId = searchParams.get("account_id");
  const canCreate = canDoAction("ACCOUNTS", "CREATE");
  const canEdit = canDoAction("ACCOUNTS", "EDIT");
  const canDelete = canDoAction("ACCOUNTS", "DELETE");
  const canSelect=canDoAction("ACCOUNTS","VIEW");
  const canViewContacts=canDoAction("CONTACTS","VIEW");
  const canViewOpportunities=canDoAction("OPPORTUNITIES","VIEW");
  const showRelationships=canViewContacts||canViewOpportunities;
  const query = searchTerm.trim();
  const filtered=Object.values(filters).some(Boolean);
  const requestQuery = new URLSearchParams({page:String(page),limit:String(LIMIT),context:"1",...(query?{search:query}:{}),sort,...Object.fromEntries(Object.entries(filters).filter(([,value])=>value))}).toString();
  const key = JSON.stringify([requestQuery,revision]);
  const current = result?.key === key ? result : null;
  const loading = !current;
  const error = current?.error;
  const rows = current?.data || [];
  const total = current?.total || 0;
  const selected=canSelect?visibleAccountSelection(selection,rows):[];
  const allSelected = rows.length > 0 && selected.length === rows.length;
  const range = pageRange(page,LIMIT,total);
  const refresh = () => {setSelection([]);setRevision(value=>value+1);};
  useEffect(()=>{
    let active = true;
    const timer = setTimeout(async ()=>{
      try {
        const response = await api.get("/api/accounts?"+requestQuery);
        if(!response?.success || !Array.isArray(response.data) || !Number.isSafeInteger(response.pagination?.totalRecords) || response.pagination.totalRecords<0) throw Error("Invalid response");
        if(!active)return;
        const total = response.pagination.totalRecords;
        const last = Math.max(1,Math.ceil(total/LIMIT));
        if(page>last){setPage(last);return;}
        setResult({key,data:response.data,total});
      } catch {if(active)setResult({key,error:"Could not load accounts. Please try again."});}
    },300);
    return ()=>{active=false;clearTimeout(timer);};
  },[key,requestQuery,page]);
  const changeSearch = value => {setSelection([]);setPage(1);setSearchTerm(value);};
  const changePage = value => {setSelection([]);setPage(value);};
  const changeFilter=(key,value,label="")=>{setSelection([]);setPage(1);setFilters(previous=>({...previous,[key]:value}));setFilterLabels(previous=>({...previous,[key]:label}));};
  const changeSort=value=>{setSelection([]);setPage(1);setSort(value);};
  const resetFilters=()=>{setSelection([]);setPage(1);setFilters(EMPTY_FILTERS);setFilterLabels({});};
  const openAccount = id => setSearchParams(prev=>{const next=new URLSearchParams(prev);next.set("account_id",id);return next;});
  const closeAccount = () => setSearchParams(prev=>{const next=new URLSearchParams(prev);next.delete("account_id");return next;});
  const newAccount = () => {if(canCreate&&!busy){setAccountToEdit(null);setIsAddModalOpen(true);}};
  const editAccount = account => {if(canEdit&&!busy){setAccountToEdit(account);setIsAddModalOpen(true);}};
  const deleteAccounts=async ids=>{
    const targets=visibleAccountSelection(ids,rows);
    if(!canDelete||busy||deleteLock.current||!targets.length)return;
    const message=targets.length===1?"Delete "+(rows.find(row=>row.account_id===targets[0])?.account_name||"account")+"?":"Delete "+targets.length+" selected accounts on this page?";
    if(!window.confirm(message))return;
    deleteLock.current=true;setBusy(true);
    try{
      const {deleted,failed}=await deleteAccountIds(targets,id=>api.delete("/api/accounts",{ids:[id]}));
      // Keep failed selections visible after reloading; never count unconfirmed writes.
      setSelection(previous=>visibleAccountSelection(previous,rows).filter(id=>!deleted.includes(id)));
      setRevision(value=>value+1);
      if(failed.length)toast.error(deleted.length+" deleted; "+failed.length+" could not be confirmed");
      else toast.success(deleted.length===1?"Account deleted":deleted.length+" accounts deleted");
    }finally{deleteLock.current=false;setBusy(false);}
  };
  if(viewAccountId)return <div className="al-detail-host"><AccountDetailView key={viewAccountId} isOpen accountId={viewAccountId} onClose={()=>{closeAccount();refresh();}} onEdit={account=>{closeAccount();editAccount(account);}}/></div>;
  const columns=(canSelect?7:6)+1+Number(showRelationships);
  return <section className="cl-page al-page" aria-labelledby="al-heading">
    <header className="cl-header">
      <div className="cl-heading-line"><h1 id="al-heading">Accounts</h1>{!loading&&!error&&<span className="cl-count">{total.toLocaleString()}</span>}</div>
      <div className="cl-header-actions">
        {canSelect&&<ContactExport resource="accounts" rows={accountsForExport(rows,selected)} selectedCount={selected.length} page={page} columns={exportColumns} disabled={loading||Boolean(error)||!rows.length||busy}/>}
        {canCreate&&<button type="button" className="cl-button cl-primary" disabled={busy} onClick={newAccount}><Plus size={18} aria-hidden="true"/> New account</button>}
      </div>
    </header>
    <AccountListFilters filters={filters} labels={filterLabels} sort={sort} onFilter={changeFilter} onSort={changeSort} onReset={resetFilters} disabled={busy} searchControl={<div className="cl-search"><Search size={18} aria-hidden="true"/><input type="search" aria-label="Search accounts" placeholder="Search accounts…" value={searchTerm} maxLength={200} disabled={busy} onChange={event=>changeSearch(event.target.value)}/>{searchTerm&&<button type="button" className="cl-icon" disabled={busy} aria-label="Clear search" onClick={()=>changeSearch("")}><X size={16}/></button>}</div>}/>
    {selected.length>0&&<div className="cl-selection-bar"><div className="cl-toolbar-right"><span role="status">{selected.length} selected</span><button type="button" className="cl-button" disabled={busy} onClick={()=>setSelection([])}>Clear</button>{canDelete&&<button type="button" className="cl-button cl-danger" disabled={busy} onClick={()=>deleteAccounts(selected)}><Trash2 size={16}/> Delete selected</button>}</div></div>}
    <div className="cl-table-wrap" aria-busy={loading}>
      <table className="cl-table al-table" data-selectable={canSelect} aria-label="Accounts" role="table">
        <colgroup>{canSelect&&<col className="al-check-col"/>}<col className="al-name-col"/><col/><col/><col/><col className="al-owner-col"/>{showRelationships&&<col className="al-relationships-col"/>}<col className="al-status-col"/><col className="al-actions-col"/></colgroup>
        <thead role="rowgroup"><tr role="row">
          {canSelect&&<th scope="col" role="columnheader" className="cl-check-heading"><SelectionCheckbox label="Select all accounts on this page" checked={allSelected} mixed={selected.length>0&&!allSelected} disabled={loading||busy||!rows.length} onChange={()=>setSelection(allSelected?[]:rows.map(row=>row.account_id))}/><span className="cl-mobile-select-label" aria-hidden="true">Select page</span></th>}
          {["Account","Industry","Type","Location","Owner",...(showRelationships?["Relationships"]:[]),"Status"].map(label=><th key={label} scope="col" role="columnheader">{label}</th>)}<th scope="col" role="columnheader" className="cl-actions-heading">Actions</th>
        </tr></thead>
        <tbody role="rowgroup">
          {loading?<tr className="cl-state-row" role="row"><td role="cell" colSpan={columns}><div role="status" aria-label="Loading accounts" className="cl-skeleton">{Array.from({length:6},(_,index)=><div key={index} aria-hidden="true" className="cl-skeleton-line"><i/><span/><span/><span/></div>)}</div></td></tr>:
            error?<tr className="cl-state-row" role="row"><td role="cell" colSpan={columns}><div role="alert" className="cl-state"><AlertCircle size={25}/><strong>Unable to load accounts</strong><p>{error}</p><button type="button" className="cl-button" onClick={refresh}>Retry</button></div></td></tr>:
            !rows.length?<tr className="cl-state-row" role="row"><td role="cell" colSpan={columns}><div className="cl-state"><Briefcase size={28}/><strong>{query||filtered?"No matching accounts":"No accounts yet"}</strong><p>{query||filtered?"Try another search or clear your filters.":"Create an account to start managing company relationships."}</p>{query||filtered?<button type="button" className="cl-button" onClick={()=>{changeSearch("");resetFilters();}}>Clear search and filters</button>:canCreate&&<button type="button" className="cl-button cl-primary" onClick={newAccount}>New account</button>}</div></td></tr>:
            rows.map(account=>{
              const id=account.account_id,name=account.account_name||"Unnamed account",checked=selected.includes(id);
              return <tr key={id} role="row" data-selected={checked}>
                {canSelect&&<td role="cell" className="cl-select-cell"><SelectionCheckbox label={"Select "+name} checked={checked} disabled={busy} onChange={()=>setSelection(previous=>checked?previous.filter(value=>value!==id):[...previous,id])}/></td>}
                <td role="cell" className="cl-identity-cell"><div className="cl-identity"><span className="cl-avatar al-avatar" aria-hidden="true">{accountInitials(name)}</span><div className="cl-identity-text"><button type="button" className="cl-name cl-truncate al-name" title={name} disabled={busy} onClick={()=>openAccount(id)}>{name}</button><span className="cl-meta cl-muted cl-truncate">{account.account_code||"—"}</span></div></div></td>
                <Cell label="Industry">{account.account_industry||account.industry?.industry_name||"Not set"}</Cell>
                <Cell label="Type">{accountTypeLabel(account.account_type)}</Cell>
                <Cell label="Location">{accountLocation(account)}</Cell>
                <Cell label="Owner"><span className="al-owner">{account.relationshipContext?.ownerName||"Unavailable"}</span></Cell>
                {showRelationships&&<Cell label="Relationships"><div className="al-relationships">{canViewContacts&&<RelationshipCount label="Contacts" metric={account.relationshipContext?.contacts}/>}{canViewOpportunities&&<RelationshipCount label="Open opportunities" metric={account.relationshipContext?.openOpportunities}/>}</div></Cell>}
                <Cell label="Status"><span className="cl-stage al-status" data-status={account.account_account_status}><i aria-hidden="true"/>{accountStatusLabel(account.account_account_status)}</span></Cell>
                <td role="cell" className="cl-actions-cell"><RowActions account={account} canEdit={canEdit} canDelete={canDelete} disabled={busy} onView={()=>openAccount(id)} onEdit={()=>editAccount(account)} onDelete={()=>deleteAccounts([id])}/></td>
              </tr>;
            })}
        </tbody>
      </table>
    </div>
    <footer className="cl-footer"><span className="cl-muted" role="status">{loading?"Loading accounts…":error?"Accounts unavailable":`Showing ${range.first}–${range.last} of ${total} accounts`}</span><div className="cl-pagination"><button type="button" className="cl-icon" aria-label="Previous page" disabled={page===1||loading||Boolean(error)||busy} onClick={()=>changePage(page-1)}><ChevronLeft size={18}/></button><span>Page {page} of {range.pages}</span><button type="button" className="cl-icon" aria-label="Next page" disabled={page>=range.pages||loading||Boolean(error)||busy} onClick={()=>changePage(page+1)}><ChevronRight size={18}/></button></div></footer>
    <AddAccountModal isOpen={isAddModalOpen} onClose={()=>{setIsAddModalOpen(false);setAccountToEdit(null);}} onSuccess={refresh} accountToEdit={accountToEdit}/>
  </section>;
}

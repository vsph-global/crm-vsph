import { useState, useEffect, useRef, useCallback, useId } from "react";
import { createPortal } from "react-dom";
import { Search, Edit2, Trash2, Megaphone, Plus, Eye, MoreHorizontal, ChevronLeft, ChevronRight, X, AlertCircle, Mail, Download } from "lucide-react";
import { api } from "../utils/api";
import { exportCsv } from "../utils/csv";
import AddCampaignModal from "../components/modals/AddCampaignModal";
import CampaignDetailView from "../components/CampaignDetailView";
import CampaignEmailComposer from "../components/CampaignEmailComposer";
import CampaignEmailHistory from "../components/CampaignEmailHistory";
import CampaignListFilters from "../components/campaign/CampaignListFilters.jsx";
import { readSessionValue } from "../utils/session.js";
import { canDoAction } from "../utils/modules";
import { pageRange, safeSpreadsheetValue } from "../components/contact/contactListUtils.js";
import { campaignMetricLabel, campaignDateLabel, visibleCampaignSelection, validateCampaignPage, deleteCampaignIds } from "../components/campaign/campaignListUtils.mjs";
import toast from "react-hot-toast";
import "./contactsList.css";
import "./campaignsList.css";

const LIMIT = 20;
const EMPTY_FILTERS={owner:"",dateFrom:"",dateTo:""};
const exportColumns = [
  { label: "Name", value: row => safeSpreadsheetValue(row.campaign_name) },
  { label: "Owner", value: row => safeSpreadsheetValue(row.user?.user_name) },
  { label: "Created", value: row => campaignDateLabel(row.campaign_created_at) },
];
function SelectionCheckbox({ checked, mixed = false, label, onChange, disabled }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = mixed; }, [mixed]);
  return <label className="cl-checkbox-target" title={label}><input ref={ref} type="checkbox" className="cl-checkbox" aria-label={label} checked={checked} disabled={disabled} onChange={onChange}/></label>;
}

function RowActions({ campaign, canEdit, canDelete, disabled, onView, onEdit, onDelete }) {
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
    <button ref={trigger} type="button" className="cl-icon cl-row-menu-trigger" disabled={disabled} aria-label={"Actions for " + (campaign.campaign_name || "Unnamed campaign")} aria-expanded={open} aria-controls={open ? id : undefined} onClick={toggle}><MoreHorizontal size={19} aria-hidden="true"/></button>
    {open && createPortal(<div id={id} ref={menu} className="cl-menu" style={position} role="group" aria-label={"Actions for " + (campaign.campaign_name || "Unnamed campaign")}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== trigger.current) close(); }}>
      <button type="button" onClick={() => run(onView)}><Eye size={16} aria-hidden="true"/> View campaign</button>
      {canEdit && <button type="button" onClick={() => run(onEdit)}><Edit2 size={16} aria-hidden="true"/> Edit campaign</button>}
      {canDelete && <button type="button" className="cl-menu-danger" onClick={() => run(onDelete)}><Trash2 size={16} aria-hidden="true"/> Delete campaign</button>}
    </div>, document.body)}
  </>;
}

function Cell({ label, children }) {
  return <td role="cell" className="cl-data-cell"><span className="cl-mobile-label" aria-hidden="true">{label}</span>{children}</td>;
}


export default function Campaigns() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filters,setFilters]=useState(EMPTY_FILTERS);
  const [ownerLabel,setOwnerLabel]=useState("");
  const [sort,setSort]=useState("created_desc");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [selection, setSelection] = useState([]);
  const [busy, setBusy] = useState(false);
  const deleteLock = useRef(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [campaignToEdit, setCampaignToEdit] = useState(null);
  const [viewCampaignId, setViewCampaignId] = useState(null);
  const [activeTab, setActiveTab] = useState("campaigns");
  const [composerOpen, setComposerOpen] = useState(false);
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const tabRefs = useRef({});
  const canCreate = canDoAction("CAMPAIGNS", "CREATE");
  const canEdit = canDoAction("CAMPAIGNS", "EDIT");
  const canDelete = canDoAction("CAMPAIGNS", "DELETE");
  const canView = canDoAction("CAMPAIGNS", "VIEW");
  const canViewContacts=canDoAction("CONTACTS","VIEW");
  const canViewOpportunities=canDoAction("OPPORTUNITIES","VIEW");
  const query = searchTerm.trim();
  const scoped=readSessionValue("vsph_user_role")!=="SUPER_ADMIN";
  const filtered=Object.values(filters).some(Boolean);
  const dateError=filters.dateFrom&&filters.dateTo&&filters.dateFrom>filters.dateTo?"Start date must be on or before end date.":"";
  const requestQuery = new URLSearchParams({page:String(page),limit:String(LIMIT),discovery:"1",sort,...(query?{search:query}:{}),...Object.fromEntries(Object.entries(filters).filter(([,value])=>value))}).toString();
  const key = JSON.stringify([requestQuery, revision]);
  const current = result?.key === key ? result : null;
  const loading = activeTab === "campaigns" && canView && !current && !dateError;
  const error = dateError||current?.error;
  const rows = error ? [] : current?.data || [];
  const total = error ? 0 : current?.total || 0;
  const selected = canDelete ? visibleCampaignSelection(selection, rows) : [];
  const allSelected = rows.length > 0 && selected.length === rows.length;
  const range = pageRange(page, LIMIT, total);
  const refresh = () => { setSelection([]); setRevision(value => value + 1); };

  useEffect(() => {
    if (!canView || activeTab !== "campaigns" || dateError) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const response = validateCampaignPage(await api.get("/api/campaigns?" + requestQuery));
        if (!active) return;
        const last = Math.max(1, Math.ceil(response.total / LIMIT));
        if (page > last) { setSelection([]); setPage(last); return; }
        setResult({ key, ...response });
      } catch {
        if (active) setResult({ key, error: "Could not load campaigns. Please try again." });
      }
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [key, requestQuery, page, activeTab, canView, dateError]);

  const changeSearch = value => { setSelection([]); setPage(1); setSearchTerm(value); };
  const changeFilter=(field,value,label="")=>{setSelection([]);setPage(1);setFilters(previous=>({...previous,[field]:value}));if(field==="owner")setOwnerLabel(label);};
  const resetFilters=()=>{setSelection([]);setPage(1);setFilters(EMPTY_FILTERS);setOwnerLabel("");};
  const changeSort=value=>{setSelection([]);setPage(1);setSort(value);};
  const changePage = value => { setSelection([]); setPage(value); };
  const changeTab = value => {
    if (busy || value === activeTab) return;
    setSelection([]); setActiveTab(value);
    if (value === "campaigns") setRevision(previous => previous + 1);
  };
  const newCampaign = () => { if (canCreate && !busy) { setCampaignToEdit(null); setIsAddModalOpen(true); } };
  const editCampaign = campaign => { if (canEdit && !busy) { setCampaignToEdit(campaign); setIsAddModalOpen(true); } };
  const deleteCampaigns = async ids => {
    const targets = visibleCampaignSelection(ids, rows);
    if (!canDelete || busy || deleteLock.current || !targets.length) return;
    const name = rows.find(row => row.campaign_id === targets[0])?.campaign_name || "campaign";
    if (!window.confirm(targets.length === 1 ? 'Delete campaign "' + name + '"?' : "Delete " + targets.length + " selected campaigns?")) return;
    deleteLock.current = true; setBusy(true);
    try {
      const confirmed = await deleteCampaignIds(targets, id => api.delete("/api/campaigns/" + encodeURIComponent(id)));
      if (confirmed) toast.success(targets.length === 1 ? "Campaign deleted" : "Campaigns deleted");
      else toast.error("Some deletions could not be confirmed. Review the refreshed list.");
      refresh();
    } finally { deleteLock.current = false; setBusy(false); }
  };
  const exportPage = () => {
    if (!rows.length || loading || error || busy || !canView) return;
    try { exportCsv("campaigns-page-" + page + ".csv", rows, exportColumns); }
    catch { toast.error("Could not export campaigns."); }
  };
  const columns = 4 + Number(canDelete) + Number(canViewContacts) + Number(canViewOpportunities);
  if (!canView) return <section className="cl-page"><div className="cl-state" role="alert">Campaigns are not available for your role.</div></section>;
  if (viewCampaignId) return <section className="cl-page cm-page cm-detail-host" aria-label="Campaign details">
    <button type="button" className="cl-button" onClick={()=>{setViewCampaignId(null);refresh();}}><ChevronLeft size={17} aria-hidden="true"/> Back to campaigns</button>
    <CampaignDetailView key={viewCampaignId} isOpen campaignId={viewCampaignId} onClose={()=>{setViewCampaignId(null);refresh();}} onEdit={campaign=>{setViewCampaignId(null);editCampaign(campaign);}}/>
  </section>;
  return <section className="cl-page cm-page" aria-labelledby="cm-heading">
    <header className="cl-header">
      <div className="cl-heading-line"><h1 id="cm-heading">Campaigns</h1>{activeTab === "campaigns" && !loading && !error && <span className="cl-count">{total.toLocaleString()}</span>}</div>
      <div className="cl-header-actions">
        {activeTab === "campaigns" && <button type="button" className="cl-button" disabled={loading || Boolean(error) || !rows.length || busy} onClick={exportPage}><Download size={17} aria-hidden="true"/> Export page</button>}
        {canCreate && <button type="button" className={activeTab === "emails" ? "cl-button cl-primary" : "cl-button"} disabled={busy} onClick={() => setComposerOpen(true)}><Mail size={17} aria-hidden="true"/> New email</button>}
        {canCreate && activeTab === "campaigns" && <button type="button" className="cl-button cl-primary" disabled={busy} onClick={newCampaign}><Plus size={18} aria-hidden="true"/> New campaign</button>}
      </div>
    </header>
    <div className="cm-tabs" role="tablist" aria-label="Campaign workspace">
      {[["campaigns","Campaigns"],["emails","Email history"]].map(([id,label]) => <button key={id} ref={node => { tabRefs.current[id]=node; }} type="button" id={"cm-tab-"+id} role="tab" aria-selected={activeTab===id} aria-controls={"cm-panel-"+id} tabIndex={activeTab===id?0:-1} disabled={busy} onClick={()=>changeTab(id)} onKeyDown={event=>{
        if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === "Home" ? "campaigns" : event.key === "End" ? "emails" : id === "campaigns" ? "emails" : "campaigns";
        changeTab(next); tabRefs.current[next]?.focus();
      }}>{label}</button>)}
    </div>
    <div id="cm-panel-campaigns" role="tabpanel" aria-labelledby="cm-tab-campaigns" hidden={activeTab!=="campaigns"}>
      {activeTab==="campaigns" && <>
      <CampaignListFilters filters={filters} ownerLabel={ownerLabel} sort={sort} onFilter={changeFilter} onSort={changeSort} onReset={resetFilters} disabled={busy} dateError={dateError} scoped={scoped} searchControl={<div className="cl-search"><Search size={18} aria-hidden="true"/><input type="search" aria-label="Search campaigns" placeholder="Search campaigns…" maxLength={200} value={searchTerm} disabled={busy} onChange={event=>changeSearch(event.target.value)}/>{searchTerm&&<button type="button" className="cl-icon" aria-label="Clear search" disabled={busy} onClick={()=>changeSearch("")}><X size={16} aria-hidden="true"/></button>}</div>}/>
      {selected.length>0&&<div className="cl-selection-bar"><div className="cl-toolbar-right"><span role="status">{selected.length} selected</span><button type="button" className="cl-button" disabled={busy} onClick={()=>setSelection([])}>Clear</button><button type="button" className="cl-button cl-danger" disabled={busy} onClick={()=>deleteCampaigns(selected)}><Trash2 size={16} aria-hidden="true"/> Delete selected</button></div></div>}
      <div className="cl-table-wrap" aria-busy={loading}>
        <table className="cl-table cm-table" data-selectable={canDelete} aria-label="Campaigns" role="table">
          <colgroup>{canDelete&&<col className="cm-check-col"/>}<col className="cm-name-col"/><col/><col/>{canViewContacts&&<col className="cm-metric-col"/>}{canViewOpportunities&&<col className="cm-metric-col"/>}<col className="cm-actions-col"/></colgroup>
          <thead role="rowgroup"><tr role="row">
            {canDelete&&<th scope="col" role="columnheader" className="cl-check-heading"><SelectionCheckbox label="Select all campaigns on this page" checked={allSelected} mixed={selected.length>0&&!allSelected} disabled={loading||busy||!rows.length} onChange={()=>setSelection(allSelected?[]:rows.map(row=>row.campaign_id))}/><span className="cl-mobile-select-label" aria-hidden="true">Select page</span></th>}
            {["Campaign","Owner","Created",...(canViewContacts?["Contacts"]:[]),...(canViewOpportunities?["Open opportunities"]:[])].map(label=><th key={label} scope="col" role="columnheader">{label}</th>)}<th scope="col" role="columnheader" className="cl-actions-heading">Actions</th>
          </tr></thead>
          <tbody role="rowgroup">
            {loading?<tr className="cl-state-row" role="row"><td role="cell" colSpan={columns}><div role="status" aria-label="Loading campaigns" className="cl-skeleton">{Array.from({length:6},(_,index)=><div key={index} aria-hidden="true" className="cl-skeleton-line"><i/><span/><span/><span/></div>)}</div></td></tr>:
            error?<tr className="cl-state-row" role="row"><td role="cell" colSpan={columns}><div role="alert" className="cl-state"><AlertCircle size={25}/><strong>{dateError?"Invalid date range":"Unable to load campaigns"}</strong><p>{error}</p>{dateError?<button type="button" className="cl-button" onClick={resetFilters}>Reset filters</button>:<button type="button" className="cl-button" onClick={refresh}>Retry</button>}</div></td></tr>:
            !rows.length?<tr className="cl-state-row" role="row"><td role="cell" colSpan={columns}><div className="cl-state"><Megaphone size={28}/><strong>{query||filtered?"No matching campaigns":"No campaigns yet"}</strong><p>{query||filtered?"Try another search or clear your filters.":"Create a campaign to organize outreach."}</p>{query||filtered?<button type="button" className="cl-button" onClick={()=>{changeSearch("");resetFilters();}}>Clear search and filters</button>:canCreate&&<button type="button" className="cl-button cl-primary" onClick={newCampaign}>New campaign</button>}</div></td></tr>:
            rows.map(campaign=>{
              const id=campaign.campaign_id,name=campaign.campaign_name||"Unnamed campaign",checked=selected.includes(id);
              return <tr key={id} role="row" data-selected={checked}>
                {canDelete&&<td role="cell" className="cl-select-cell"><SelectionCheckbox label={"Select "+name} checked={checked} disabled={busy} onChange={()=>setSelection(previous=>checked?previous.filter(value=>value!==id):[...previous,id])}/></td>}
                <td role="cell" className="cl-identity-cell"><div className="cl-identity"><span className="cl-avatar cm-avatar" aria-hidden="true"><Megaphone size={18}/></span><div className="cl-identity-text"><button type="button" className="cl-name cl-truncate cm-name" title={name} disabled={busy} onClick={()=>setViewCampaignId(id)}>{name}</button></div></div></td>
                <Cell label="Owner">{campaign.user?.user_name||"Unassigned"}</Cell>
                <Cell label="Created">{campaignDateLabel(campaign.campaign_created_at)}</Cell>
                {canViewContacts&&<Cell label="Contacts"><span className="cm-metric" aria-label={"Contacts: "+campaignMetricLabel(campaign.relationshipContext?.contacts)}>{campaignMetricLabel(campaign.relationshipContext?.contacts)}</span></Cell>}
                {canViewOpportunities&&<Cell label="Open opportunities"><span className="cm-metric" aria-label={"Open opportunities: "+campaignMetricLabel(campaign.relationshipContext?.openOpportunities)}>{campaignMetricLabel(campaign.relationshipContext?.openOpportunities)}</span></Cell>}
                <td role="cell" className="cl-actions-cell"><RowActions campaign={campaign} canEdit={canEdit} canDelete={canDelete} disabled={busy} onView={()=>setViewCampaignId(id)} onEdit={()=>editCampaign(campaign)} onDelete={()=>deleteCampaigns([id])}/></td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
      <footer className="cl-footer"><span className="cl-muted" role="status">{loading?"Loading campaigns…":error?"Campaigns unavailable":"Showing "+range.first+"–"+range.last+" of "+total+" campaigns"}</span><div className="cl-pagination"><button type="button" className="cl-icon" aria-label="Previous page" disabled={page===1||loading||Boolean(error)||busy} onClick={()=>changePage(page-1)}><ChevronLeft size={18}/></button><span>Page {page} of {range.pages}</span><button type="button" className="cl-icon" aria-label="Next page" disabled={page>=range.pages||loading||Boolean(error)||busy} onClick={()=>changePage(page+1)}><ChevronRight size={18}/></button></div></footer>
      </>}
    </div>
    <div id="cm-panel-emails" role="tabpanel" aria-labelledby="cm-tab-emails" hidden={activeTab!=="emails"}>{activeTab==="emails"&&<CampaignEmailHistory refreshKey={historyRefresh}/>}</div>
    <AddCampaignModal isOpen={isAddModalOpen} onClose={()=>{setIsAddModalOpen(false);setCampaignToEdit(null);}} onSuccess={refresh} campaignToEdit={campaignToEdit}/>
    <CampaignEmailComposer isOpen={composerOpen} onClose={()=>setComposerOpen(false)} onSent={()=>{setHistoryRefresh(value=>value+1);setSelection([]);setActiveTab("emails");}}/>
  </section>;
}

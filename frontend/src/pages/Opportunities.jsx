import {useState,useEffect,useRef,useCallback,useId} from "react";
import {useSearchParams} from "react-router-dom";
import {createPortal} from "react-dom";
import {Search,Edit2,Trash2,TrendingUp,Plus,Eye,MoreHorizontal,ChevronLeft,ChevronRight,X,AlertCircle,Download} from "lucide-react";
import {api} from "../utils/api";
import {exportCsv} from "../utils/csv";
import AddOpportunityModal from "../components/modals/AddOpportunityModal";
import OppDetailView from "../components/OppDetailView";
import {canDoAction} from "../utils/modules";
import {pageRange,safeSpreadsheetValue} from "../components/contact/contactListUtils.js";
import {stageLabel,closeDateLabel,opportunityAmountLabel,opportunityCloseContext,visibleOpportunitySelection,deleteOpportunityIds,validOpportunityList} from "../components/opportunity/opportunityListUtils.mjs";
import toast from "react-hot-toast";
import "./contactsList.css";
import "./opportunitiesList.css";
import OpportunityListFilters from "../components/opportunity/OpportunityListFilters.jsx";
import OpportunityRelation from "../components/opportunity/OpportunityRelation.jsx";

const LIMIT=20;
const EMPTY_FILTERS={stage:"",owner:"",account:"",closeFrom:"",closeTo:""};
const exportColumns=[
  {label:"Name",value:row=>row.opportunity_name},
  {label:"Stage",value:row=>stageLabel(row.opportunity_stage)},
  {label:"Close date",value:row=>closeDateLabel(row.opportunity_close_date)},
  {label:"Owner",value:row=>row.opportunity_owner?.user_name},
  {label:"Account",value:row=>row.opportunity_account?.account_name},
];
function SelectionCheckbox({ checked, mixed = false, label, onChange, disabled }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = mixed; }, [mixed]);
  return <label className="cl-checkbox-target" title={label}><input ref={ref} type="checkbox" className="cl-checkbox" aria-label={label} checked={checked} disabled={disabled} onChange={onChange}/></label>;
}

function RowActions({ opportunity, canEdit, canDelete, disabled, onView, onEdit, onDelete }) {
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
    <button ref={trigger} type="button" className="cl-icon cl-row-menu-trigger" disabled={disabled} aria-label={"Actions for " + (opportunity.opportunity_name || "Unnamed opportunity")} aria-expanded={open} aria-controls={open ? id : undefined} onClick={toggle}><MoreHorizontal size={19} aria-hidden="true"/></button>
    {open && createPortal(<div id={id} ref={menu} className="cl-menu" style={position} role="group" aria-label={"Actions for " + (opportunity.opportunity_name || "Unnamed opportunity")}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== trigger.current) close(); }}>
      <button type="button" onClick={() => run(onView)}><Eye size={16} aria-hidden="true"/> View opportunity</button>
      {canEdit && <button type="button" onClick={() => run(onEdit)}><Edit2 size={16} aria-hidden="true"/> Edit opportunity</button>}
      {canDelete && <button type="button" className="cl-menu-danger" onClick={() => run(onDelete)}><Trash2 size={16} aria-hidden="true"/> Delete opportunity</button>}
    </div>, document.body)}
  </>;
}

function Cell({ label, children }) {
  return <td role="cell" className="cl-data-cell"><span className="cl-mobile-label" aria-hidden="true">{label}</span>{children}</td>;
}


export default function Opportunities(){
  const [searchTerm,setSearchTerm]=useState("");
  const [filters,setFilters]=useState(EMPTY_FILTERS);
  const [filterLabels,setFilterLabels]=useState({});
  const [sort,setSort]=useState("created_desc");
  const [page,setPage]=useState(1);
  const [revision,setRevision]=useState(0);
  const [result,setResult]=useState(null);
  const [selection,setSelection]=useState([]);
  const [busy,setBusy]=useState(false);
  const deleteLock=useRef(false);
  const [isAddModalOpen,setIsAddModalOpen]=useState(false);
  const [opportunityToEdit,setOpportunityToEdit]=useState(null);
  const [searchParams,setSearchParams]=useSearchParams();
  const viewId=searchParams.get("opportunity_id");
  const canView=canDoAction("OPPORTUNITIES","VIEW");
  const canCreate=canDoAction("OPPORTUNITIES","CREATE");
  const canEdit=canDoAction("OPPORTUNITIES","EDIT");
  const canDelete=canDoAction("OPPORTUNITIES","DELETE");
  const canSelect=canView&&canDelete;
  const canViewAccounts=canDoAction("ACCOUNTS","VIEW");
  const canViewContacts=canDoAction("CONTACTS","VIEW");
  const showRelated=canViewAccounts||canViewContacts;
  const query=searchTerm.trim();
  const filtered=Object.values(filters).some(Boolean);
  const requestQuery=new URLSearchParams({page:String(page),limit:String(LIMIT),discovery:"1",sort,...(query?{search:query}:{}),...Object.fromEntries(Object.entries(filters).filter(([key,value])=>value&&(key!=="account"||canViewAccounts)))}).toString();
  const key=JSON.stringify([requestQuery,revision]);
  const current=result?.key===key?result:null;
  const loading=!current;
  const error=current?.error;
  const rows=current?.data||[];
  const total=current?.total||0;
  const selected=canSelect?visibleOpportunitySelection(selection,rows):[];
  const allSelected=rows.length>0&&selected.length===rows.length;
  const range=pageRange(page,LIMIT,total);
  const refresh=()=>{setSelection([]);setRevision(value=>value+1);};
  useEffect(()=>{
    let active=true;
    const timer=setTimeout(async()=>{
      try{
        const response=await api.get("/api/opportunities?"+requestQuery);
        if(!validOpportunityList(response))throw Error("Invalid opportunity list response");
        if(!active)return;
        const total=response.pagination.totalRecords;
        const last=Math.max(1,Math.ceil(total/LIMIT));
        if(page>last){setPage(last);return;}
        setResult({key,data:response.data,total});
      }catch{if(active)setResult({key,error:"Could not load opportunities. Please try again."});}
    },300);
    return()=>{active=false;clearTimeout(timer);};
  },[key,requestQuery,page]);
  const changeSearch=value=>{setSelection([]);setPage(1);setSearchTerm(value);};
  const changeFilter=(field,value,label="")=>{setSelection([]);setPage(1);setFilters(previous=>{
    const next={...previous,[field]:value};
    if(next.closeFrom&&next.closeTo&&next.closeFrom>next.closeTo){
      if(field==="closeFrom")next.closeTo="";else if(field==="closeTo")next.closeFrom="";
    }
    return next;
  });setFilterLabels(previous=>({...previous,[field]:label}));};
  const changeSort=value=>{setSelection([]);setPage(1);setSort(value);};
  const resetFilters=()=>{setSelection([]);setPage(1);setFilters(previous=>({...EMPTY_FILTERS,owner:previous.owner==="me"?"me":""}));setFilterLabels({});};
  const changePage=value=>{setSelection([]);setPage(value);};
  const openOpportunity=id=>setSearchParams(prev=>{const next=new URLSearchParams(prev);next.set("opportunity_id",id);return next;});
  const closeOpportunity=()=>setSearchParams(prev=>{const next=new URLSearchParams(prev);next.delete("opportunity_id");return next;});
  const newOpportunity=()=>{if(canCreate&&!busy){setOpportunityToEdit(null);setIsAddModalOpen(true);}};
  const editOpportunity=record=>{if(canEdit&&!busy){setOpportunityToEdit(record);setIsAddModalOpen(true);}};
  const deleteOpportunities=async ids=>{
    const targets=visibleOpportunitySelection(ids,rows);
    if(!canDelete||busy||deleteLock.current||!targets.length)return;
    const message=targets.length===1?"Delete "+(rows.find(row=>row.opportunity_id===targets[0])?.opportunity_name||"opportunity")+"?":"Delete "+targets.length+" selected opportunities on this page?";
    if(!window.confirm(message))return;
    deleteLock.current=true;setBusy(true);
    try{
      const {deleted,failed}=await deleteOpportunityIds(targets,id=>api.delete("/api/opportunities/"+encodeURIComponent(id)));
      setSelection(previous=>previous.filter(id=>!deleted.includes(id)));
      setRevision(value=>value+1);
      if(failed.length)toast.error(deleted.length+" deleted; "+failed.length+" could not be confirmed");
      else toast.success(deleted.length===1?"Opportunity deleted":deleted.length+" opportunities deleted");
    }finally{deleteLock.current=false;setBusy(false);}
  };
  const download=()=>{
    if(!canView||loading||error||busy||!rows.length)return;
    try{exportCsv("opportunities.csv",rows,exportColumns.map(column=>({...column,value:row=>safeSpreadsheetValue(column.value(row))})));}
    catch{toast.error("Could not export opportunities. Please try again.");}
  };
  if(viewId)return <div className="ol-detail-host"><button type="button" className="cl-button ol-back" onClick={()=>{closeOpportunity();refresh();}}><ChevronLeft size={16} aria-hidden="true"/> Back to opportunities</button><OppDetailView key={viewId} isOpen opportunityId={viewId} onClose={()=>{closeOpportunity();refresh();}} onEdit={record=>{closeOpportunity();editOpportunity(record);}}/></div>;
  const columns=6+Number(showRelated)+Number(canSelect);
  return <section className="cl-page ol-page" aria-labelledby="ol-heading">
    <header className="cl-header">
      <div className="cl-heading-line"><h1 id="ol-heading">Opportunities</h1>{!loading&&!error&&<span className="cl-count">{total.toLocaleString()}</span>}</div>
      <div className="cl-header-actions">
        {canView&&<button type="button" className="cl-button" disabled={loading||Boolean(error)||!rows.length||busy} onClick={download}><Download size={17} aria-hidden="true"/> Export page</button>}
        {canCreate&&<button type="button" className="cl-button cl-primary" disabled={busy} onClick={newOpportunity}><Plus size={18} aria-hidden="true"/> New opportunity</button>}
      </div>
    </header>
    <OpportunityListFilters filters={filters} labels={filterLabels} sort={sort} onFilter={changeFilter} onSort={changeSort} onReset={resetFilters} disabled={busy} canViewAccounts={canViewAccounts} searchControl={<div className="cl-search"><Search size={18} aria-hidden="true"/><input type="search" aria-label="Search opportunities" placeholder="Search opportunities…" maxLength={200} value={searchTerm} disabled={busy} onChange={event=>changeSearch(event.target.value)}/>{searchTerm&&<button type="button" className="cl-icon" aria-label="Clear search" disabled={busy} onClick={()=>changeSearch("")}><X size={16} aria-hidden="true"/></button>}</div>}/>
    {selected.length>0&&<div className="cl-selection-bar"><div className="cl-toolbar-right"><span className="cl-selection-count" role="status">{selected.length} selected</span><button type="button" className="cl-button" disabled={busy} onClick={()=>setSelection([])}>Clear</button>{canDelete&&<button type="button" className="cl-button cl-danger" disabled={busy} onClick={()=>deleteOpportunities(selected)}><Trash2 size={16} aria-hidden="true"/> Delete selected</button>}</div></div>}
    <div className="cl-table-wrap" aria-busy={loading}>
      <table className="cl-table ol-table" data-related={showRelated} data-selectable={canSelect} aria-label="Opportunities" role="table">
        <colgroup>{canSelect&&<col className="ol-check-col"/>}<col className="ol-name-col"/><col className="ol-stage-col"/><col className="ol-value-col"/><col className="ol-date-col"/><col className="ol-owner-col"/>{showRelated&&<col className="ol-account-col"/>}<col className="ol-actions-col"/></colgroup>
        <thead role="rowgroup"><tr role="row">
          {canSelect&&<th scope="col" role="columnheader" className="cl-check-heading"><SelectionCheckbox label="Select all opportunities on this page" checked={allSelected} mixed={selected.length>0&&!allSelected} disabled={loading||busy||!rows.length} onChange={()=>setSelection(allSelected?[]:rows.map(row=>row.opportunity_id))}/><span className="cl-mobile-select-label" aria-hidden="true">Select page</span></th>}
          {["Opportunity","Stage","Deal value","Close date","Owner",...(showRelated?["Related records"]:[])].map(label=><th key={label} scope="col" role="columnheader">{label}</th>)}<th scope="col" role="columnheader" className="cl-actions-heading">Actions</th>
        </tr></thead>
        <tbody role="rowgroup">
          {loading?<tr className="cl-state-row" role="row"><td role="cell" colSpan={columns}><div role="status" aria-label="Loading opportunities" className="cl-skeleton">{Array.from({length:6},(_,index)=><div key={index} aria-hidden="true" className="cl-skeleton-line"><i/><span/><span/><span/></div>)}</div></td></tr>:
          error?<tr className="cl-state-row" role="row"><td role="cell" colSpan={columns}><div role="alert" className="cl-state"><AlertCircle size={25} aria-hidden="true"/><strong>Unable to load opportunities</strong><p>{error}</p><button type="button" className="cl-button" onClick={refresh}>Retry</button></div></td></tr>:
          !rows.length?<tr className="cl-state-row" role="row"><td role="cell" colSpan={columns}><div className="cl-state"><TrendingUp size={28} aria-hidden="true"/><strong>{query||filtered?"No matching opportunities":"No opportunities yet"}</strong><p>{query||filtered?"Try another search or clear your filters.":"Create an opportunity to start tracking a potential deal."}</p>{query||filtered?<button type="button" className="cl-button" onClick={()=>{changeSearch("");setFilters(EMPTY_FILTERS);setFilterLabels({});}}>Clear search and filters</button>:canCreate&&<button type="button" className="cl-button cl-primary" onClick={newOpportunity}>New opportunity</button>}</div></td></tr>:
          rows.map(opportunity=>{
            const id=opportunity.opportunity_id,name=opportunity.opportunity_name||"Unnamed opportunity",checked=selected.includes(id);
            const closeContext=opportunityCloseContext(opportunity.opportunity_close_date,opportunity.opportunity_stage);
            return <tr key={id} role="row" data-selected={checked}>
              {canSelect&&<td role="cell" className="cl-select-cell"><SelectionCheckbox label={"Select "+name} checked={checked} disabled={busy} onChange={()=>setSelection(previous=>checked?previous.filter(value=>value!==id):[...previous,id])}/></td>}
              <td role="cell" className="cl-identity-cell"><div className="cl-identity"><span className="cl-avatar ol-avatar" aria-hidden="true"><TrendingUp size={17}/></span><div className="cl-identity-text"><button type="button" className="cl-name cl-truncate ol-name" title={name} disabled={busy} onClick={()=>openOpportunity(id)}>{name}</button>{opportunity.opportunity_next_step&&<span className="cl-meta cl-truncate ol-next-step" title={opportunity.opportunity_next_step}>Next: {opportunity.opportunity_next_step}</span>}</div></div></td>
              <Cell label="Stage"><span className="cl-stage ol-stage" data-stage={opportunity.opportunity_stage||"UNSET"}><i aria-hidden="true"/>{stageLabel(opportunity.opportunity_stage)}</span></Cell>
              <Cell label="Deal value"><span className="ol-value">{opportunityAmountLabel(opportunity.opportunity_value,opportunity.opportunity_currency)}</span></Cell>
              <Cell label="Close date"><span className="ol-date">{closeDateLabel(opportunity.opportunity_close_date)}</span>{closeContext&&<span className="cl-meta ol-close-context" data-kind={closeContext.kind}>{closeContext.label}</span>}</Cell>
              <Cell label="Owner">{opportunity.opportunity_owner?.user_name||"Not set"}</Cell>
              {showRelated&&<Cell label="Related records"><div className="ol-relations">{canViewAccounts&&<div><span className="ol-relation-kind">Account</span><OpportunityRelation record={opportunity} kind="account"/></div>}{canViewContacts&&<div><span className="ol-relation-kind">Contact</span><OpportunityRelation record={opportunity} kind="contact"/></div>}</div></Cell>}
              <td role="cell" className="cl-actions-cell"><RowActions opportunity={opportunity} canEdit={canEdit} canDelete={canDelete} disabled={busy} onView={()=>openOpportunity(id)} onEdit={()=>editOpportunity(opportunity)} onDelete={()=>deleteOpportunities([id])}/></td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>
    <footer className="cl-footer"><span className="cl-muted" role="status">{loading?"Loading opportunities…":error?"Opportunities unavailable":`Showing ${range.first}–${range.last} of ${total} opportunities`}</span><div className="cl-pagination"><button type="button" className="cl-icon" aria-label="Previous page" disabled={page===1||loading||Boolean(error)||busy} onClick={()=>changePage(page-1)}><ChevronLeft size={18} aria-hidden="true"/></button><span>Page {page} of {range.pages}</span><button type="button" className="cl-icon" aria-label="Next page" disabled={page>=range.pages||loading||Boolean(error)||busy} onClick={()=>changePage(page+1)}><ChevronRight size={18} aria-hidden="true"/></button></div></footer>
    <AddOpportunityModal isOpen={isAddModalOpen} onClose={()=>{setIsAddModalOpen(false);setOpportunityToEdit(null);}} onSuccess={refresh} opportunityToEdit={opportunityToEdit}/>
  </section>;
}

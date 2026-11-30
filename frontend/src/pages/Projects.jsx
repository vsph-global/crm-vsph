import { useState, useEffect, useRef, useCallback, useId } from "react";
import { useSearchParams } from "react-router-dom";
import { createPortal } from "react-dom";
import { Search, Edit2, Trash2, Layers, Plus, Eye, MoreHorizontal, ChevronLeft, ChevronRight, X, AlertCircle, Download } from "lucide-react";
import { api } from "../utils/api";
import { exportCsv } from "../utils/csv.js";
import AddProjectModal from "../components/modals/AddProjectModal";
import ProjectDetailView from "../components/ProjectDetailView";
import { canDoAction } from "../utils/modules";
import { pageRange, safeSpreadsheetValue } from "../components/contact/contactListUtils.js";
import { projectLabel, projectDateLabel, visibleProjectSelection } from "../components/project/projectListUtils.mjs";
import toast from "react-hot-toast";
import "./contactsList.css";
import "./projectsList.css";
import ProjectListFilters from "../components/project/ProjectListFilters.jsx";


const LIMIT = 20;
const EMPTY_FILTERS={status:"",type:"",location:"",dateFrom:"",dateTo:""};
const exportColumns = [
  {label:"Name",value:row=>row.project_name},
  {label:"Type",value:row=>projectLabel(row.project_type)},
  {label:"Location",value:row=>row.project_location},
  {label:"Date",value:row=>projectDateLabel(row.project_date)},
  {label:"Status",value:row=>projectLabel(row.project_is_active)},
].map(column=>({...column,value:row=>safeSpreadsheetValue(column.value(row))}));
function SelectionCheckbox({ checked, mixed = false, label, onChange, disabled }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = mixed; }, [mixed]);
  return <label className="cl-checkbox-target" title={label}><input ref={ref} type="checkbox" className="cl-checkbox" aria-label={label} checked={checked} disabled={disabled} onChange={onChange}/></label>;
}

function RowActions({ project, canEdit, canDelete, disabled, onView, onEdit, onDelete }) {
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
    <button ref={trigger} type="button" className="cl-icon cl-row-menu-trigger" disabled={disabled} aria-label={"Actions for " + (project.project_name || "Unnamed project")} aria-expanded={open} aria-controls={open ? id : undefined} onClick={toggle}><MoreHorizontal size={19} aria-hidden="true"/></button>
    {open && createPortal(<div id={id} ref={menu} className="cl-menu" style={position} role="group" aria-label={"Actions for " + (project.project_name || "Unnamed project")}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== trigger.current) close(); }}>
      <button type="button" onClick={() => run(onView)}><Eye size={16} aria-hidden="true"/> View project</button>
      {canEdit && <button type="button" onClick={() => run(onEdit)}><Edit2 size={16} aria-hidden="true"/> Edit project</button>}
      {canDelete && <button type="button" className="cl-menu-danger" onClick={() => run(onDelete)}><Trash2 size={16} aria-hidden="true"/> Delete project</button>}
    </div>, document.body)}
  </>;
}

function Cell({ label, children }) {
  return <td role="cell" className="cl-data-cell"><span className="cl-mobile-label" aria-hidden="true">{label}</span>{children}</td>;
}

function RelationshipCount({label,metric}){
  if(metric?.status==="restricted")return null;
  const count=metric?.status==="available"&&Number.isSafeInteger(metric.count)&&metric.count>=0?metric.count:null;
  return <div className="pl-relationship"><span>{label}</span><strong aria-label={label+": "+(count===null?"Unavailable":String(count))}>{count===null?"—":count.toLocaleString()}</strong></div>;
}

export default function Projects() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filters,setFilters]=useState(EMPTY_FILTERS);
  const [sort,setSort]=useState("created_desc");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [selection, setSelection] = useState([]);
  const [busy, setBusy] = useState(false);
  const deleteLock=useRef(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const viewProjectId = searchParams.get("project_id");
  const canCreate = canDoAction("PROJECTS", "CREATE");
  const canEdit = canDoAction("PROJECTS", "EDIT");
  const canDelete = canDoAction("PROJECTS", "DELETE");
  const canSelect=canDoAction("PROJECTS","VIEW");
  const canViewContacts=canDoAction("CONTACTS","VIEW");
  const canViewOpportunities=canDoAction("OPPORTUNITIES","VIEW");
  const showRelationships=canViewContacts||canViewOpportunities;
  const query = searchTerm.trim();
  const normalizedFilters=Object.fromEntries(Object.entries(filters).map(([key,value])=>[key,value.trim()]).filter(([,value])=>value));
  const filtered=Object.keys(normalizedFilters).length>0;
  const dateError=filters.dateFrom&&filters.dateTo&&filters.dateFrom>filters.dateTo?"Start date must be on or before end date.":"";
  const requestQuery = new URLSearchParams({page:String(page),limit:String(LIMIT),context:"1",...(query?{search:query}:{}),sort,...normalizedFilters}).toString();
  const key = JSON.stringify([requestQuery,revision]);
  const current = result?.key === key ? result : null;
  const loading = !current&&!dateError;
  const error = dateError||current?.error;
  const rows = error?[]:current?.data || [];
  const total = error?0:current?.total || 0;
  const selected=canSelect?visibleProjectSelection(selection,rows):[];
  const allSelected = rows.length > 0 && selected.length === rows.length;
  const range = pageRange(page,LIMIT,total);
  const refresh = () => {setSelection([]);setRevision(value=>value+1);};
  useEffect(()=>{
    if(dateError)return;
    let active = true;
    const timer = setTimeout(async ()=>{
      try {
        const response = await api.get("/api/projects?"+requestQuery);
        if(!response?.success || !Array.isArray(response.data) || !Number.isSafeInteger(response.pagination?.totalRecords) || response.pagination.totalRecords<0) throw Error("Invalid response");
        if(!active)return;
        const total = response.pagination.totalRecords;
        const last = Math.max(1,Math.ceil(total/LIMIT));
        if(page>last){setPage(last);return;}
        setResult({key,data:response.data,total});
      } catch {if(active)setResult({key,error:"Could not load projects. Please try again."});}
    },300);
    return ()=>{active=false;clearTimeout(timer);};
  },[key,requestQuery,page,dateError]);
  const changeSearch = value => {setSelection([]);setPage(1);setSearchTerm(value);};
  const changePage = value => {setSelection([]);setPage(value);};
  const changeFilter=(field,value)=>{setSelection([]);setPage(1);setFilters(previous=>({...previous,[field]:value}));};
  const changeSort=value=>{setSelection([]);setPage(1);setSort(value);};
  const resetFilters=()=>{setSelection([]);setPage(1);setFilters(EMPTY_FILTERS);};
  const openProject = id => setSearchParams(prev=>{const next=new URLSearchParams(prev);next.set("project_id",id);return next;});
  const closeProject = () => setSearchParams(prev=>{const next=new URLSearchParams(prev);next.delete("project_id");return next;});
  const newProject = () => {if(canCreate&&!busy){setProjectToEdit(null);setIsAddModalOpen(true);}};
  const editProject = project => {if(canEdit&&!busy){setProjectToEdit(project);setIsAddModalOpen(true);}};
  const deleteProjects=async ids=>{
    const targets=visibleProjectSelection(ids,rows);
    if(!canDelete||busy||deleteLock.current||!targets.length)return;
    const message=targets.length===1?"Delete "+(rows.find(row=>row.project_id===targets[0])?.project_name||"project")+"?":"Delete "+targets.length+" selected projects on this page?";
    if(!window.confirm(message))return;
    deleteLock.current=true;setBusy(true);
    try{
      const response=await api.post("/api/projects/delete",{ids:targets});
      if(!response?.success)throw Error("Delete request rejected");
      // Legacy API does not report affected rows. Do not assert a deletion count.
      setSelection([]);setRevision(value=>value+1);
      toast.success("Delete request accepted. Refreshing project list.");
    }catch{
      setRevision(value=>value+1);
      toast.error("Could not confirm deletion. Check the refreshed list.");
    }finally{deleteLock.current=false;setBusy(false);}
  };
  if(viewProjectId)return <div className="pl-detail-host"><ProjectDetailView key={viewProjectId} isOpen projectId={viewProjectId} onClose={()=>{closeProject();refresh();}} onEdit={project=>{closeProject();editProject(project);}}/></div>;
  const columns=6+Number(canSelect)+Number(showRelationships);
  return <section className="cl-page pl-page" aria-labelledby="pl-heading">
    <header className="cl-header">
      <div className="cl-heading-line"><h1 id="pl-heading">Projects</h1>{!loading&&!error&&<span className="cl-count">{total.toLocaleString()}</span>}</div>
      <div className="cl-header-actions">
        {canSelect&&<button type="button" className="cl-button" disabled={loading||Boolean(error)||!rows.length||busy} onClick={()=>{try{exportCsv("projects-page-"+page+".csv",rows,exportColumns);}catch{toast.error("Could not export projects.");}}}><Download size={17} aria-hidden="true"/> Export page</button>}
        {canCreate&&<button type="button" className="cl-button cl-primary" disabled={busy} onClick={newProject}><Plus size={18} aria-hidden="true"/> New project</button>}
      </div>
    </header>
    <ProjectListFilters filters={filters} sort={sort} onFilter={changeFilter} onSort={changeSort} onReset={resetFilters} disabled={busy} dateError={dateError} searchControl={<div className="cl-search"><Search size={18} aria-hidden="true"/><input type="search" aria-label="Search projects" placeholder="Search projects…" value={searchTerm} maxLength={200} disabled={busy} onChange={event=>changeSearch(event.target.value)}/>{searchTerm&&<button type="button" className="cl-icon" disabled={busy} aria-label="Clear search" onClick={()=>changeSearch("")}><X size={16} aria-hidden="true"/></button>}</div>}/>
    {selected.length>0&&<div className="cl-selection-bar"><div className="cl-toolbar-right"><span role="status">{selected.length} selected</span><button type="button" className="cl-button" disabled={busy} onClick={()=>setSelection([])}>Clear</button>{canDelete&&<button type="button" className="cl-button cl-danger" disabled={busy} onClick={()=>deleteProjects(selected)}><Trash2 size={16}/> Delete selected</button>}</div></div>}
    <div className="cl-table-wrap" aria-busy={loading}>
      <table className="cl-table pl-table" data-selectable={canSelect} aria-label="Projects" role="table">
        <colgroup>{canSelect&&<col className="pl-check-col"/>}<col className="pl-name-col"/><col/><col/><col/>{showRelationships&&<col className="pl-relationships-col"/>}<col className="pl-status-col"/><col className="pl-actions-col"/></colgroup>
        <thead role="rowgroup"><tr role="row">
          {canSelect&&<th scope="col" role="columnheader" className="cl-check-heading"><SelectionCheckbox label="Select all projects on this page" checked={allSelected} mixed={selected.length>0&&!allSelected} disabled={loading||busy||!rows.length} onChange={()=>setSelection(allSelected?[]:rows.map(row=>row.project_id))}/><span className="cl-mobile-select-label" aria-hidden="true">Select page</span></th>}
          {["Project","Type","Location","Date",...(showRelationships?["Relationships"]:[]),"Status"].map(label=><th key={label} scope="col" role="columnheader">{label}</th>)}<th scope="col" role="columnheader" className="cl-actions-heading">Actions</th>
        </tr></thead>
        <tbody role="rowgroup">
          {loading?<tr className="cl-state-row" role="row"><td role="cell" colSpan={columns}><div role="status" aria-label="Loading projects" className="cl-skeleton">{Array.from({length:6},(_,index)=><div key={index} aria-hidden="true" className="cl-skeleton-line"><i/><span/><span/><span/></div>)}</div></td></tr>:
            error?<tr className="cl-state-row" role="row"><td role="cell" colSpan={columns}><div role="alert" className="cl-state"><AlertCircle size={25}/><strong>{dateError?"Invalid date range":"Unable to load projects"}</strong><p>{error}</p>{dateError?<button type="button" className="cl-button" onClick={resetFilters}>Clear filters</button>:<button type="button" className="cl-button" onClick={refresh}>Retry</button>}</div></td></tr>:
            !rows.length?<tr className="cl-state-row" role="row"><td role="cell" colSpan={columns}><div className="cl-state"><Layers size={28}/><strong>{query||filtered?"No matching projects":"No projects yet"}</strong><p>{query||filtered?"Try another search or clear your filters.":"Create a project to start managing delivery initiatives."}</p>{query||filtered?<button type="button" className="cl-button" onClick={()=>{changeSearch("");resetFilters();}}>Clear search and filters</button>:canCreate&&<button type="button" className="cl-button cl-primary" onClick={newProject}>New project</button>}</div></td></tr>:
            rows.map(project=>{
              const id=project.project_id,name=project.project_name||"Unnamed project",checked=selected.includes(id);
              return <tr key={id} role="row" data-selected={checked}>
                {canSelect&&<td role="cell" className="cl-select-cell"><SelectionCheckbox label={"Select "+name} checked={checked} disabled={busy} onChange={()=>setSelection(previous=>checked?previous.filter(value=>value!==id):[...previous,id])}/></td>}
                <td role="cell" className="cl-identity-cell"><div className="cl-identity"><span className="cl-avatar pl-avatar" aria-hidden="true"><Layers size={18}/></span><div className="cl-identity-text"><button type="button" className="cl-name cl-truncate pl-name" title={name} disabled={busy} onClick={()=>openProject(id)}>{name}</button></div></div></td>
                <Cell label="Type">{projectLabel(project.project_type)}</Cell>
                <Cell label="Location">{project.project_location||"Not set"}</Cell>
                <Cell label="Date">{projectDateLabel(project.project_date)}</Cell>
                {showRelationships&&<Cell label="Relationships"><div className="pl-relationships">{canViewContacts&&<RelationshipCount label="Contacts" metric={project.relationshipContext?.contacts}/>}{canViewOpportunities&&<RelationshipCount label="Open opportunities" metric={project.relationshipContext?.openOpportunities}/>}</div></Cell>}
                <Cell label="Status"><span className="cl-stage pl-status" data-status={project.project_is_active}><i aria-hidden="true"/>{projectLabel(project.project_is_active)}</span></Cell>
                <td role="cell" className="cl-actions-cell"><RowActions project={project} canEdit={canEdit} canDelete={canDelete} disabled={busy} onView={()=>openProject(id)} onEdit={()=>editProject(project)} onDelete={()=>deleteProjects([id])}/></td>
              </tr>;
            })}
        </tbody>
      </table>
    </div>
    <footer className="cl-footer"><span className="cl-muted" role="status">{loading?"Loading projects…":error?"Projects unavailable":`Showing ${range.first}–${range.last} of ${total} projects`}</span><div className="cl-pagination"><button type="button" className="cl-icon" aria-label="Previous page" disabled={page===1||loading||Boolean(error)||busy} onClick={()=>changePage(page-1)}><ChevronLeft size={18}/></button><span>Page {page} of {range.pages}</span><button type="button" className="cl-icon" aria-label="Next page" disabled={page>=range.pages||loading||Boolean(error)||busy} onClick={()=>changePage(page+1)}><ChevronRight size={18}/></button></div></footer>
    <AddProjectModal isOpen={isAddModalOpen} onClose={()=>{setIsAddModalOpen(false);setProjectToEdit(null);}} onSuccess={refresh} projectToEdit={projectToEdit}/>
  </section>;
}

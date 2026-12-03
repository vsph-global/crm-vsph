import { useCallback, useEffect, useRef, useState } from "react";
import {
  Plus, Edit2, Trash2, Code2, Search, X, Mail, ChevronDown, RefreshCw, Eye, List, Columns2,
} from "lucide-react";
import { canDoAction } from "../utils/modules";
import TemplateStudio from "../components/template/TemplateStudio.jsx";
import TemplateVariables from "../components/template/TemplateVariables.jsx";
import { TEMPLATE_CATEGORIES, categoryLabel } from "../components/template/templateReuse.js";
import TemplateReuseActions from "../components/template/TemplateReuseActions.jsx";
import { filterTemplates, formatTemplateDate } from "../components/template/templateLibrary.js";
import TemplatePreview from "../components/template/TemplatePreview.jsx";
import "./emailTemplates.css";
import { api } from "../utils/api";
import toast from "react-hot-toast";

const EmailTemplates = ({initialView="list"} = {}) => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("default");
  const [onlyDefault, setOnlyDefault] = useState(false);
  const [statusFilter,setStatusFilter]=useState("all");
  const [category,setCategory]=useState("all");
  const [duplicating,setDuplicating]=useState(false);
  const duplicateLock=useRef(false);
  const [view,setView]=useState(initialView==="preview"?"preview":"list");
  const [selectedId,setSelectedId]=useState(null);
  const [fullPreview,setFullPreview]=useState(null);
  const [loadError, setLoadError] = useState("");
  const [deleting, setDeleting] = useState(null);
  const deleteLock = useRef(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const canCreate=canDoAction("CONTACTS","CREATE"),canEdit=canDoAction("CONTACTS","EDIT"),canDelete=canDoAction("CONTACTS","DELETE");

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/api/email-templates?include_drafts=1");
      if (!res.success || !Array.isArray(res.data)) throw new Error("Unable to load templates.");
      setTemplates(res.data);
    } catch {
      setLoadError("Unable to load templates. Please try again.");
    } finally {
      setLoading(false);
    }
  },[]);
  useEffect(()=>{const timer=setTimeout(()=>void fetchTemplates(),0);return()=>clearTimeout(timer);},[fetchTemplates]);

  const openForm=record=>{
    if(record?!canEdit:!canCreate)return;
    setEditing(record);setFormOpen(true);
  };
  const openCreate=()=>openForm(null),openEdit=record=>openForm(record);
  const closeForm=()=>{setFormOpen(false);setEditing(null);};
  const onSaved=()=>{closeForm();void fetchTemplates();};

  const deleteTemplate = async (id, name) => {
    if (!canDelete || deleteLock.current) return;
    if (!window.confirm(`Delete template "${name}"?`)) return;
    deleteLock.current = true;
    setDeleting(id);
    try {
      const res = await api.delete(`/api/email-templates/${id}`);
      if (!res.success) throw new Error(res.message || "Failed to delete.");
      toast.success("Template deleted.");
      fetchTemplates();
    } catch (err) {
      toast.error(err.message || "Failed to delete template.");
    } finally {
      deleteLock.current = false;
      setDeleting(null);
    }
  };

  const duplicate=async record=>{
    if(!canCreate||duplicateLock.current)return;
    duplicateLock.current=true;setDuplicating(true);
    try{
      const res=await api.post("/api/email-templates/"+encodeURIComponent(record.email_template_id)+"/duplicate",{});
      if(!res.success||!res.data)throw Error(res.message||"Could not duplicate template.");
      setOnlyDefault(false);setStatusFilter("DRAFT");setSearch("");setCategory("all");setSelectedId(res.data.email_template_id);
      toast.success("Template duplicated as draft.");void fetchTemplates();
    }catch(error){toast.error(error.message||"Could not duplicate template.");}
    finally{duplicateLock.current=false;setDuplicating(false);}
  };
  const filtered = filterTemplates(templates, { search, sort, onlyDefault,status:statusFilter,category });
  const selected=filtered.find(t=>t.email_template_id===selectedId)||filtered[0];
  const fullscreenRecord=fullPreview&&templates.find(t=>t.email_template_id===fullPreview);
  const showFullPreview=id=>{setSelectedId(id);setFullPreview(id);};
  return (
    <section className="et-workspace" aria-label="Email templates workspace">
      <header className="et-heading">
        <div>
          <h1>Email Templates <span className="et-count">{loading || loadError ? "" : templates.length}</span></h1>
          <p>Manage reusable communications for your organization.</p>
        </div>
        <div className="et-heading-actions">
          <details className="et-variable-disclosure">
            <summary className="et-button"><Code2 size={17} aria-hidden="true"/> Variables <ChevronDown size={15} aria-hidden="true"/></summary>
            <div className="et-variable-reference" aria-label="Available template variables">
              <TemplateVariables/>
            </div>
          </details>
          {canCreate&&<button type="button" className="et-button et-primary" onClick={openCreate}><Plus size={18} aria-hidden="true"/> New Template</button>}
        </div>
      </header>

      <div className="et-tabs" aria-label="Template filter">
        <button type="button" aria-pressed={!onlyDefault&&statusFilter==="all"} onClick={()=>{setOnlyDefault(false);setStatusFilter("all");}}>All templates</button>
        <button type="button" aria-pressed={onlyDefault} onClick={()=>{setOnlyDefault(true);setStatusFilter("all");}}>Default</button>
        <button type="button" aria-pressed={!onlyDefault&&statusFilter==="READY"} onClick={()=>{setOnlyDefault(false);setStatusFilter("READY");}}>Ready</button>
        <button type="button" aria-pressed={!onlyDefault&&statusFilter==="DRAFT"} onClick={()=>{setOnlyDefault(false);setStatusFilter("DRAFT");}}>Drafts</button>
      </div>
      <div className="et-toolbar">
        <label className="et-search"><Search size={17} aria-hidden="true"/>
          <input type="search" aria-label="Search templates" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search templates…"/>
          {search&&<button type="button" className="et-icon" aria-label="Clear search" onClick={()=>setSearch("")}><X size={16} aria-hidden="true"/></button>}
        </label>
        <label className="et-sort"><span>Sort by</span>
          <select aria-label="Sort templates" value={sort} onChange={e=>setSort(e.target.value)}>
            <option value="default">Default first</option><option value="name">Name A–Z</option><option value="updated">Recently updated</option>
          </select>
        </label>
        <label className="et-sort et-category-filter"><span>Category</span><select aria-label="Filter by category" value={category} onChange={e=>setCategory(e.target.value)}><option value="all">All categories</option>{TEMPLATE_CATEGORIES.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <div className="et-view-switch" role="group" aria-label="Library view">
          <button type="button" className="et-button" aria-pressed={view==="list"} onClick={()=>setView("list")}><List size={16} aria-hidden="true"/> List</button>
          <button type="button" className="et-button" aria-pressed={view==="preview"} onClick={()=>setView("preview")}><Columns2 size={16} aria-hidden="true"/> Preview</button>
        </div>
      </div>

      <div className="et-list" aria-busy={loading}>
        {loading ? <div className="et-state" role="status"><span className="et-spinner" aria-hidden="true"/> Loading templates…</div>
        :loadError ? <div className="et-state"><p role="alert">{loadError}</p><button type="button" className="et-button" onClick={fetchTemplates}><RefreshCw size={16} aria-hidden="true"/> Retry</button></div>
        :filtered.length===0 ? <div className="et-state">
          <Mail size={28} aria-hidden="true"/><strong>{search||onlyDefault||statusFilter!=="all"||category!=="all"?"No matching templates":"No templates yet"}</strong>
          <p>{search||onlyDefault||statusFilter!=="all"||category!=="all"?"Try another search or clear the filter.":"Create your first reusable email template."}</p>
          {search||onlyDefault||statusFilter!=="all"||category!=="all"?<button type="button" className="et-button" onClick={()=>{setSearch("");setOnlyDefault(false);setStatusFilter("all");setCategory("all");}}>Clear search and filters</button>:canCreate&&<button type="button" className="et-button et-primary" onClick={openCreate}><Plus size={16} aria-hidden="true"/> New Template</button>}
        </div>:view==="preview"?<div className="et-split">
          <nav className="et-split-list" aria-label="Select a template to preview">
            {filtered.map(t=><button type="button" key={t.email_template_id} className="et-select-template" aria-pressed={selected?.email_template_id===t.email_template_id} onClick={()=>setSelectedId(t.email_template_id)}><Mail size={17} aria-hidden="true"/><span><strong>{t.name}</strong><small>{t.subject||"(No subject)"}</small><small className="et-category-label">{categoryLabel(t.category)}</small>{t.status==="DRAFT"?<small className="et-draft-label">Draft · Not sendable</small>:t.is_default&&<small className="et-default">Default template</small>}</span></button>)}
          </nav>
          {selected&&<div className="et-split-detail"><TemplatePreview record={selected} onExpand={()=>showFullPreview(selected.email_template_id)} extraActions={<>{canEdit&&<button type="button" className="et-button" onClick={()=>openEdit(selected)}><Edit2 size={16} aria-hidden="true"/> Edit template</button>}<TemplateReuseActions record={selected} canDuplicate={canCreate} busy={duplicating} onDuplicate={duplicate}/></>}/></div>}
        </div>:<table className="et-table" aria-label="Email templates">
          <colgroup><col className="et-col-name"/><col className="et-col-subject"/><col className="et-col-date"/><col className="et-col-actions"/></colgroup>
          <thead><tr><th scope="col">Template name</th><th scope="col">Subject</th><th scope="col">Last modified</th><th scope="col" className="et-action-cell">Actions</th></tr></thead>
          <tbody>{filtered.map(t=><tr key={t.email_template_id}>
            <td className="et-name-cell"><div className="et-identity"><Mail size={19} aria-hidden="true"/><div><span className="et-name">{t.name}</span><span className="et-category-label">{categoryLabel(t.category)}</span>{t.status==="DRAFT"?<span className="et-draft-label">Draft · Not sendable</span>:t.is_default&&<span className="et-default">Default template</span>}</div></div></td>
            <td className="et-subject-cell"><span className="et-mobile-label" aria-hidden="true">Subject</span><span className="et-field-value">{t.subject||"—"}</span></td>
            <td className="et-date-cell"><span className="et-mobile-label" aria-hidden="true">Last modified</span><span className="et-field-value">{formatTemplateDate(t.updated_at)}</span></td>
            <td className="et-action-cell"><div className="et-row-actions">
              <button type="button" className="et-icon" aria-label={"Preview "+t.name} title={"Preview "+t.name} onClick={()=>showFullPreview(t.email_template_id)}><Eye size={17} aria-hidden="true"/></button>
              {canEdit&&<button type="button" className="et-icon" aria-label={"Edit "+t.name} title={"Edit "+t.name} onClick={()=>openEdit(t)}><Edit2 size={16} aria-hidden="true"/></button>}
              {canDelete&&<button type="button" className="et-icon et-danger" disabled={deleting!==null} aria-label={"Delete "+t.name} title={"Delete "+t.name} onClick={()=>deleteTemplate(t.email_template_id,t.name)}>{deleting===t.email_template_id?<span className="et-spinner" aria-hidden="true"/>:<Trash2 size={16} aria-hidden="true"/>}</button>}
              <TemplateReuseActions record={t} canDuplicate={canCreate} busy={duplicating} onDuplicate={duplicate}/>
            </div></td>
          </tr>)}</tbody>
        </table>}
      </div>
      {!loading&&!loadError&&<p className="et-footer" role="status">Showing {filtered.length} of {templates.length} templates</p>}

      {fullscreenRecord&&<TemplatePreview record={fullscreenRecord} fullscreen onClose={()=>setFullPreview(null)}/>}
      {formOpen&&<TemplateStudio record={editing} canWrite={editing?canEdit:canCreate} canCreate={canCreate} onClose={closeForm} onSaved={onSaved}/>}


    </section>
  );
};

export default EmailTemplates;

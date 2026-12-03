import { useCallback, useEffect, useRef, useState } from "react";
import {
  Plus, Edit2, Trash2, Code2, Search, X, Mail, ChevronDown, Copy, RefreshCw, Eye, List, Columns2,
} from "lucide-react";
import Button from "../components/ui/Button";
import CreationSurface from "../components/ui/CreationSurface";
import { canDoAction } from "../utils/modules";
import { templateDraft, templateErrors, insertTemplateVariable } from "../components/template/templateDraft.js";
import { filterTemplates, formatTemplateDate } from "../components/template/templateLibrary.js";
import TemplatePreview from "../components/template/TemplatePreview.jsx";
import "./emailTemplates.css";
import { api } from "../utils/api";
import toast from "react-hot-toast";

const VARIABLES = [
  { key: "{{contact_firstname}}", label: "Contact First Name" },
  { key: "{{contact_lastname}}", label: "Contact Last Name" },
  { key: "{{contact_name}}", label: "Contact Full Name" },
  { key: "{{contact_email}}", label: "Contact Email" },
  { key: "{{employee_name}}", label: "Your Name (sender)" },
  { key: "{{employee_email}}", label: "Your Email (sender)" },
  { key: "{{company_name}}", label: "Company Name" },
  { key: "{{company_tagline}}", label: "Company Tagline" },
  { key: "{{company_website}}", label: "Company Website" },
  { key: "{{current_date}}", label: "Current Date" },
];

const EmailTemplates = ({initialView="list"} = {}) => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("default");
  const [onlyDefault, setOnlyDefault] = useState(false);
  const [view,setView]=useState(initialView==="preview"?"preview":"list");
  const [selectedId,setSelectedId]=useState(null);
  const [fullPreview,setFullPreview]=useState(null);
  const [draftPreview,setDraftPreview]=useState(false);
  const [loadError, setLoadError] = useState("");
  const [deleting, setDeleting] = useState(null);
  const deleteLock = useRef(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(templateDraft);
  const [saving,setSaving]=useState(false), [errors,setErrors]=useState({}), [saveError,setSaveError]=useState("");
  const initial=useRef(""), lock=useRef(false), htmlInput=useRef(null);
  const canCreate=canDoAction("CONTACTS","CREATE"),canEdit=canDoAction("CONTACTS","EDIT"),canDelete=canDoAction("CONTACTS","DELETE");

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/api/email-templates");
      if (!res.success || !Array.isArray(res.data)) throw new Error("Unable to load templates.");
      setTemplates(res.data);
    } catch {
      setLoadError("Unable to load templates. Please try again.");
    } finally {
      setLoading(false);
    }
  },[]);
  useEffect(()=>{const timer=setTimeout(()=>void fetchTemplates(),0);return()=>clearTimeout(timer);},[fetchTemplates]);

  const openForm = (record) => {
    if(record?!canEdit:!canCreate)return;
    const draft=templateDraft(record);
    initial.current=JSON.stringify(draft);
    setDraftPreview(false);setEditing(record);setForm(draft);setErrors({});setSaveError("");setFormOpen(true);
  };
  const openCreate=()=>openForm(null),openEdit=record=>openForm(record);
  const closeForm=()=>{setFormOpen(false);setEditing(null);};
  const requestClose=()=>{
    if(lock.current||saving)return;
    if(initial.current!==JSON.stringify(form)&&!window.confirm("Discard unsaved template changes?"))return;
    closeForm();
  };
  const change=(key,value)=>{setForm(prev=>({...prev,[key]:value}));setErrors(prev=>({...prev,[key]:undefined}));};
  const saveTemplate = async (e) => {
    e.preventDefault();
    if(lock.current||(editing?!canEdit:!canCreate))return;
    const validation=templateErrors(form);
    setErrors(validation);setSaveError("");
    if(Object.keys(validation).length){setDraftPreview(false);requestAnimationFrame(()=>document.getElementById("template-"+Object.keys(validation)[0])?.focus());return;}
    lock.current=true;setSaving(true);
    try {
      const res=editing?await api.put("/api/email-templates/"+editing.email_template_id,form):await api.post("/api/email-templates",form);
      if(!res.success)throw Error(res.message||"Failed to save template.");
      toast.success(editing?"Template updated.":"Template created.");closeForm();fetchTemplates();
    }catch(err){setSaveError(err.message||"Failed to save template.");}
    finally{lock.current=false;setSaving(false);}
  };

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

  const filtered = filterTemplates(templates, { search, sort, onlyDefault });
  const selected=filtered.find(t=>t.email_template_id===selectedId)||filtered[0];
  const fullscreenRecord=fullPreview&&templates.find(t=>t.email_template_id===fullPreview);
  const showFullPreview=id=>{setSelectedId(id);setFullPreview(id);};
  const copyVariable = async (key) => {
    try { await navigator.clipboard.writeText(key); toast.success("Variable copied."); }
    catch { toast.error("Unable to copy. Select the variable text to copy it manually."); }
  };

  const insertVar = key => {
    const node=htmlInput.current,start=node?.selectionStart??form.body_html.length,end=node?.selectionEnd??start;
    change("body_html",insertTemplateVariable(form.body_html,key,start,end));
    requestAnimationFrame(()=>{node?.focus();node?.setSelectionRange(start+key.length,start+key.length);});
  };
  const fieldProps=key=>({id:"template-"+key,name:key,value:form[key],onChange:e=>change(key,e.target.value),"aria-invalid":Boolean(errors[key]),"aria-describedby":errors[key]?"template-error-"+key:undefined});
  const fieldError=key=>errors[key]?<p role="alert" id={"template-error-"+key}>{errors[key]}</p>:null;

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
              <h2>Template variables</h2>
              <p>Use these placeholders to personalize email content.</p>
              {VARIABLES.map(v=><div className="et-variable-row" key={v.key}>
                <div><span>{v.label}</span><code>{v.key}</code></div>
                <button type="button" className="et-icon" aria-label={"Copy "+v.label} onClick={()=>copyVariable(v.key)}><Copy size={16} aria-hidden="true"/></button>
              </div>)}
            </div>
          </details>
          {canCreate&&<button type="button" className="et-button et-primary" onClick={openCreate}><Plus size={18} aria-hidden="true"/> New Template</button>}
        </div>
      </header>

      <div className="et-tabs" aria-label="Template filter">
        <button type="button" aria-pressed={!onlyDefault} onClick={()=>setOnlyDefault(false)}>All templates</button>
        <button type="button" aria-pressed={onlyDefault} onClick={()=>setOnlyDefault(true)}>Default</button>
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
        <div className="et-view-switch" role="group" aria-label="Library view">
          <button type="button" className="et-button" aria-pressed={view==="list"} onClick={()=>setView("list")}><List size={16} aria-hidden="true"/> List</button>
          <button type="button" className="et-button" aria-pressed={view==="preview"} onClick={()=>setView("preview")}><Columns2 size={16} aria-hidden="true"/> Preview</button>
        </div>
      </div>

      <div className="et-list" aria-busy={loading}>
        {loading ? <div className="et-state" role="status"><span className="et-spinner" aria-hidden="true"/> Loading templates…</div>
        :loadError ? <div className="et-state"><p role="alert">{loadError}</p><button type="button" className="et-button" onClick={fetchTemplates}><RefreshCw size={16} aria-hidden="true"/> Retry</button></div>
        :filtered.length===0 ? <div className="et-state">
          <Mail size={28} aria-hidden="true"/><strong>{search||onlyDefault?"No matching templates":"No templates yet"}</strong>
          <p>{search||onlyDefault?"Try another search or clear the filter.":"Create your first reusable email template."}</p>
          {search||onlyDefault?<button type="button" className="et-button" onClick={()=>{setSearch("");setOnlyDefault(false);}}>Clear search and filters</button>:canCreate&&<button type="button" className="et-button et-primary" onClick={openCreate}><Plus size={16} aria-hidden="true"/> New Template</button>}
        </div>:view==="preview"?<div className="et-split">
          <nav className="et-split-list" aria-label="Select a template to preview">
            {filtered.map(t=><button type="button" key={t.email_template_id} className="et-select-template" aria-pressed={selected?.email_template_id===t.email_template_id} onClick={()=>setSelectedId(t.email_template_id)}><Mail size={17} aria-hidden="true"/><span><strong>{t.name}</strong><small>{t.subject||"(No subject)"}</small>{t.is_default&&<small className="et-default">Default template</small>}</span></button>)}
          </nav>
          {selected&&<div className="et-split-detail"><TemplatePreview record={selected} onExpand={()=>showFullPreview(selected.email_template_id)} extraActions={canEdit?<button type="button" className="et-button" onClick={()=>openEdit(selected)}><Edit2 size={16} aria-hidden="true"/> Edit template</button>:null}/></div>}
        </div>:<table className="et-table" aria-label="Email templates">
          <colgroup><col className="et-col-name"/><col className="et-col-subject"/><col className="et-col-date"/><col className="et-col-actions"/></colgroup>
          <thead><tr><th scope="col">Template name</th><th scope="col">Subject</th><th scope="col">Last modified</th><th scope="col" className="et-action-cell">Actions</th></tr></thead>
          <tbody>{filtered.map(t=><tr key={t.email_template_id}>
            <td className="et-name-cell"><div className="et-identity"><Mail size={19} aria-hidden="true"/><div><span className="et-name">{t.name}</span>{t.is_default&&<span className="et-default">Default template</span>}</div></div></td>
            <td className="et-subject-cell"><span className="et-mobile-label" aria-hidden="true">Subject</span><span className="et-field-value">{t.subject||"—"}</span></td>
            <td className="et-date-cell"><span className="et-mobile-label" aria-hidden="true">Last modified</span><span className="et-field-value">{formatTemplateDate(t.updated_at)}</span></td>
            <td className="et-action-cell"><div className="et-row-actions">
              <button type="button" className="et-icon" aria-label={"Preview "+t.name} title={"Preview "+t.name} onClick={()=>showFullPreview(t.email_template_id)}><Eye size={17} aria-hidden="true"/></button>
              {canEdit&&<button type="button" className="et-icon" aria-label={"Edit "+t.name} title={"Edit "+t.name} onClick={()=>openEdit(t)}><Edit2 size={16} aria-hidden="true"/></button>}
              {canDelete&&<button type="button" className="et-icon et-danger" disabled={deleting!==null} aria-label={"Delete "+t.name} title={"Delete "+t.name} onClick={()=>deleteTemplate(t.email_template_id,t.name)}>{deleting===t.email_template_id?<span className="et-spinner" aria-hidden="true"/>:<Trash2 size={16} aria-hidden="true"/>}</button>}
            </div></td>
          </tr>)}</tbody>
        </table>}
      </div>
      {!loading&&!loadError&&<p className="et-footer" role="status">Showing {filtered.length} of {templates.length} templates</p>}

      {fullscreenRecord&&<TemplatePreview record={fullscreenRecord} fullscreen onClose={()=>setFullPreview(null)}/>}
      {formOpen&&<CreationSurface isOpen expanded title={editing?"Edit template":"New email template"} busy={saving} onClose={requestClose}
        headerActions={<p>Reusable content · saving does not send email</p>}
        footer={<><Button type="button" variant="secondary" disabled={saving} onClick={requestClose}>Cancel</Button><Button type="submit" form="template-form" disabled={saving}>{saving?"Saving…":editing?"Update template":"Create template"}</Button></>}>
        <div className="et-draft-preview-toolbar"><button type="button" className="et-button" disabled={saving} aria-pressed={draftPreview} onClick={()=>setDraftPreview(v=>!v)}><Eye size={16} aria-hidden="true"/> {draftPreview?"Return to editing":"Preview draft"}</button><span>Preview does not save or send.</span></div>
        {draftPreview&&<TemplatePreview record={form} draft/>}
        <form id="template-form" onSubmit={saveTemplate} noValidate hidden={draftPreview}>
          {saveError&&<div role="alert" className="creation-account-error">{saveError}</div>}
          <fieldset disabled={saving} inert={saving||undefined} className="template-editor">
            <div className="template-main">
              <div className="creation-field"><label htmlFor="template-name">Template name *</label><input {...fieldProps("name")} data-creation-initial-focus="" aria-required="true" placeholder="e.g. Welcome New Client"/>{fieldError("name")}</div>
              <div className="creation-field"><label htmlFor="template-subject">Subject *</label><input {...fieldProps("subject")} aria-required="true" placeholder="Email subject"/>{fieldError("subject")}</div>
              <div className="creation-field"><label htmlFor="template-body_html">Email body (HTML) *</label><textarea {...fieldProps("body_html")} ref={htmlInput} aria-required="true" rows={14} className="font-mono" placeholder="Enter HTML source"/>{fieldError("body_html")}</div>
              <div className="creation-field"><label htmlFor="template-body_text">Plain text body (optional)</label><textarea {...fieldProps("body_text")} rows={5} placeholder="Plain text fallback for email clients"/></div>
              <label className="template-default"><input type="checkbox" checked={form.is_default} onChange={e=>change("is_default",e.target.checked)}/> Set as default template</label>
            </div>
            <aside className="template-variables" aria-label="Template variables">
              <h3>Insert variable</h3><p>Insert at the HTML cursor. Variables are resolved when the email is personalized.</p>
              {VARIABLES.map(v=><button key={v.key} type="button" onClick={()=>insertVar(v.key)}><span>{v.label}</span><code>{v.key}</code></button>)}
            </aside>
          </fieldset>
        </form>
      </CreationSurface>}

    </section>
  );
};

export default EmailTemplates;

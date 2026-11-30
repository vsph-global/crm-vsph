import { useCallback, useEffect, useRef, useState } from "react";
import {
  Plus, Edit2, Trash2, Code2,
} from "lucide-react";
import Button from "../components/ui/Button";
import CreationSurface from "../components/ui/CreationSurface";
import { canDoAction } from "../utils/modules";
import { templateDraft, templateErrors, insertTemplateVariable } from "../components/template/templateDraft.js";
import PageHeader from "../components/ui/PageHeader";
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

const EmailTemplates = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(templateDraft);
  const [saving,setSaving]=useState(false), [errors,setErrors]=useState({}), [saveError,setSaveError]=useState("");
  const initial=useRef(""), lock=useRef(false), htmlInput=useRef(null);
  const canCreate=canDoAction("CONTACTS","CREATE"),canEdit=canDoAction("CONTACTS","EDIT"),canDelete=canDoAction("CONTACTS","DELETE");

  const fetchTemplates = useCallback(async () => {
    try {
      const res = await api.get("/api/email-templates");
      if (res.success) setTemplates(res.data || []);
    } catch {
      toast.error("Failed to load templates");
    } finally {
      setLoading(false);
    }
  },[]);
  useEffect(()=>{const timer=setTimeout(()=>void fetchTemplates(),0);return()=>clearTimeout(timer);},[fetchTemplates]);

  const openForm = (record) => {
    if(record?!canEdit:!canCreate)return;
    const draft=templateDraft(record);
    initial.current=JSON.stringify(draft);
    setEditing(record);setForm(draft);setErrors({});setSaveError("");setFormOpen(true);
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
    if(Object.keys(validation).length){document.getElementById("template-"+Object.keys(validation)[0])?.focus();return;}
    lock.current=true;setSaving(true);
    try {
      const res=editing?await api.put("/api/email-templates/"+editing.email_template_id,form):await api.post("/api/email-templates",form);
      if(!res.success)throw Error(res.message||"Failed to save template.");
      toast.success(editing?"Template updated.":"Template created.");closeForm();fetchTemplates();
    }catch(err){setSaveError(err.message||"Failed to save template.");}
    finally{lock.current=false;setSaving(false);}
  };

  const deleteTemplate = async (id, name) => {
    if (!canDelete) return;
    if (!window.confirm(`Delete template "${name}"?`)) return;
    try {
      const res = await api.delete(`/api/email-templates/${id}`);
      if (!res.success) throw new Error(res.message || "Failed to delete.");
      toast.success("Template deleted.");
      fetchTemplates();
    } catch (err) {
      toast.error(err.message || "Failed to delete template.");
    }
  };

  const filtered = templates.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase())
  );

  const insertVar = key => {
    const node=htmlInput.current,start=node?.selectionStart??form.body_html.length,end=node?.selectionEnd??start;
    change("body_html",insertTemplateVariable(form.body_html,key,start,end));
    requestAnimationFrame(()=>{node?.focus();node?.setSelectionRange(start+key.length,start+key.length);});
  };
  const fieldProps=key=>({id:"template-"+key,name:key,value:form[key],onChange:e=>change(key,e.target.value),"aria-invalid":Boolean(errors[key]),"aria-describedby":errors[key]?"template-error-"+key:undefined});
  const fieldError=key=>errors[key]?<p role="alert" id={"template-error-"+key}>{errors[key]}</p>:null;

  return (
    <div className="p-6">
      <PageHeader title="Email Templates" subtitle="Create and manage reusable email templates" />

      <div className="flex gap-2 mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search templates…"
          className="w-full max-w-md border border-slate-200 rounded px-3 py-2 text-[13px] focus:outline-none focus:border-blue-400"
        />
        {canCreate&&<Button variant="primary" onClick={openCreate}>
          <Plus size={16} /> New Template
        </Button>}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10 text-slate-500">
          <div className="flex flex-col items-center gap-2">
            <svg className="animate-spin h-6 w-6 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <span>Loading templates…</span>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-3 text-[11px] font-bold text-slate-500 uppercase">Name</th>
                <th className="px-4 py-3 text-[11px] font-bold text-slate-500 uppercase">Subject</th>
                <th className="px-4 py-3 text-[11px] font-bold text-slate-500 uppercase text-center">Default</th>
                <th className="px-4 py-3 text-[11px] font-bold text-slate-500 uppercase text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-4 py-8 text-center text-slate-500">
                    No templates found.
                  </td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr key={t.email_template_id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 text-[13px] font-medium text-slate-800">
                      {t.name}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-slate-600 truncate max-w-xs">
                      {t.subject}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {t.is_default ? (
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">Default</span>
                      ) : (
                        <span className="text-[10px] text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {canEdit&&<Button
                        variant="outline"
                        size="sm"
                        aria-label={"Edit "+t.name}
                        onClick={() => openEdit(t)}
                        className="mr-2"
                      >
                        <Edit2 size={14} /> Edit
                      </Button>}
                      {canDelete&&<Button
                        variant="outline"
                        size="sm"
                        aria-label={"Delete "+t.name}
                        onClick={() => deleteTemplate(t.email_template_id, t.name)}
                        className="text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 size={14} /> Delete
                      </Button>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {formOpen&&<CreationSurface isOpen expanded title={editing?"Edit template":"New email template"} busy={saving} onClose={requestClose}
        headerActions={<p>Reusable content · saving does not send email</p>}
        footer={<><Button type="button" variant="secondary" disabled={saving} onClick={requestClose}>Cancel</Button><Button type="submit" form="template-form" disabled={saving}>{saving?"Saving…":editing?"Update template":"Create template"}</Button></>}>
        <form id="template-form" onSubmit={saveTemplate} noValidate>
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

      {/* Variables help */}
      <div className="mt-8 bg-slate-50 border border-slate-200 rounded-xl p-5">
        <h4 className="text-xs font-bold text-slate-500 uppercase mb-3 flex items-center gap-2">
          <Code2 size={14} /> Available Template Variables
        </h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-slate-600">
          {VARIABLES.map((v) => (
            <span key={v.key} className="flex items-center gap-1.5">
              <span className="font-mono text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">{v.key}</span>
              <span>{v.label}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default EmailTemplates;

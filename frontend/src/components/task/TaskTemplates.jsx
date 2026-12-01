import {useEffect,useRef,useState} from "react";
import {Plus,Edit2,Archive,ChevronLeft,ChevronRight,LayoutTemplate} from "lucide-react";
import {api} from "../../utils/api.js";
import CreationSurface from "../ui/CreationSurface.jsx";
import {taskLabel} from "./taskWorkspace.mjs";
const blank={name:"",subject:"",description:"",category:"",priority:"NORMAL",due_days:"",target:"",unit:""};
const draftOf=t=>t?Object.fromEntries(Object.keys(blank).map(key=>[key,t[key]??""])):{...blank};
function TemplateEditor({template,onClose,onSaved}){
  const [draft,setDraft]=useState(()=>draftOf(template)),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const lock=useRef(false);
  const change=(key,value)=>setDraft(old=>({...old,[key]:value}));
  function close(){if(!lock.current&&(!Object.keys(blank).some(key=>draft[key]!==draftOf(template)[key])||window.confirm("Discard unsaved template changes?")))onClose();}
  async function save(event){
    event.preventDefault();if(lock.current)return;
    const payload={...draft,due_days:draft.due_days===""?null:Number(draft.due_days),target:draft.target===""?null:Number(draft.target),unit:draft.target===""?null:draft.unit};
    lock.current=true;setBusy(true);setError("");
    try{
      const result=template?await api.patch("/api/tasks/templates/"+encodeURIComponent(template.template_id),payload):await api.post("/api/tasks/templates",payload);
      if(!result.success)throw Error(result.message||"Could not save template.");
      onSaved();
    }catch(err){setError(err.message||"Could not save template.");}
    finally{lock.current=false;setBusy(false);}
  }
  const field=(name,label,extra={})=><div className="creation-field"><label htmlFor={"tt-"+name}>{label}</label><input id={"tt-"+name} value={draft[name]} onChange={e=>change(name,e.target.value)} {...extra}/></div>;
  return <CreationSurface isOpen title={template?"Edit template":"New template"} busy={busy} onClose={close} footer={<><button className="tw-button" disabled={busy} onClick={close}>Cancel</button><button type="submit" form="tt-form" className="tw-button tw-primary" disabled={busy}>{busy?"Saving…":"Save template"}</button></>}>
    <form id="tt-form" onSubmit={save}><fieldset className="creation-quick-fields" disabled={busy}>
      {error&&<p role="alert" className="tw-inspector-error">{error}</p>}
      {field("name","Template name",{required:true,maxLength:191})}{field("subject","Task subject",{required:true,maxLength:191})}
      <div className="creation-field"><label htmlFor="tt-description">Description</label><textarea id="tt-description" rows={3} value={draft.description} maxLength={10000} onChange={e=>change("description",e.target.value)}/></div>
      {field("category","Category",{maxLength:191})}
      <div className="creation-field"><label htmlFor="tt-priority">Priority</label><select id="tt-priority" value={draft.priority} onChange={e=>change("priority",e.target.value)}>{["NORMAL","HIGH","LOW"].map(p=><option key={p} value={p}>{taskLabel(p)}</option>)}</select></div>
      {field("due_days","Due in days (optional)",{type:"number",min:0,max:365,step:1})}
      {field("target","Target quantity (optional)",{type:"number",min:1,max:1000000000,step:1})}
      {draft.target!==""&&field("unit","Unit",{required:true,maxLength:191,placeholder:"e.g. calls"})}
      <p className="creation-help">Leave target blank for an ordinary task. Each new task keeps its own template snapshot.</p>
    </fieldset></form>
  </CreationSurface>;
}
export default function TaskTemplates({manager,canCreate,onClose,onUse}){
  const [page,setPage]=useState(1),[revision,setRevision]=useState(0),[result,setResult]=useState(null),[editor,setEditor]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const lock=useRef(false),key=page+":"+revision;
  useEffect(()=>{
    let active=true;
    api.get("/api/tasks/templates?page="+page+"&limit=10").then(res=>{
      if(!res.success||!Array.isArray(res.data)||!Array.isArray(res.starters)||!res.pagination)throw Error(res.message||"Templates unavailable.");
      if(active)setResult({key,data:res});
    }).catch(err=>{if(active)setResult({key,error:err.message||"Templates unavailable."});});
    return ()=>{active=false;};
  },[key,page]);
  const data=result?.key===key?result.data:null;
  async function toggle(template){
    if(!manager||lock.current)return;
    if(template.active&&!window.confirm("Deactivate this template? Existing tasks will stay unchanged."))return;
    lock.current=true;setBusy(true);setError("");
    try{
      const res=await api.patch("/api/tasks/templates/"+encodeURIComponent(template.template_id),{active:!template.active});
      if(!res.success)throw Error(res.message||"Could not update template.");
      setRevision(n=>n+1);
    }catch(err){setError(err.message||"Could not update template.");}
    finally{lock.current=false;setBusy(false);}
  }
  function card(t){return <article key={t.template_id} className="tw-template-card">
    <div><strong>{t.name}</strong><span>{t.category||"General"} · {t.target==null?"Ordinary task":t.target+" "+t.unit}{t.active?"":" · Inactive"}</span></div>
    <p>{t.subject}</p>
    <div className="tw-template-actions">{t.active&&canCreate&&<button className="tw-button tw-primary" disabled={busy} onClick={()=>onUse(t)}>Use template</button>}
      {manager&&!t.builtin&&<><button className="tw-button" disabled={busy} onClick={()=>setEditor({template:t})}><Edit2 size={14}/> Edit</button><button className="tw-button" disabled={busy} onClick={()=>toggle(t)}><Archive size={14}/>{t.active?"Deactivate":"Activate"}</button></>}
      {t.builtin&&<span className="tw-muted">Starter</span>}
    </div>
  </article>;}
  return <>
    <CreationSurface isOpen onClose={onClose} title="Task templates" busy={busy} footer={<button className="tw-button" disabled={busy} onClick={onClose}>Close</button>}>
      <div className="tw-template-catalog">
        {manager&&<button className="tw-button tw-primary" disabled={busy} onClick={()=>setEditor({})}><Plus size={16}/> New template</button>}
        {error&&<p className="tw-inspector-error" role="alert">{error}</p>}
        {result?.key!==key?<p role="status">Loading templates…</p>:result.error?<div role="alert"><p>{result.error}</p><button className="tw-button" onClick={()=>setRevision(n=>n+1)}>Retry templates</button></div>:data&&<>
          <h3><LayoutTemplate size={16}/> Starter templates</h3>{data.starters.map(card)}
          <h3>Organization templates</h3>{data.data.length?data.data.map(card):<p className="tw-muted">No custom templates yet.</p>}
          {data.pagination.totalPages>1&&<div className="tw-template-actions"><button className="tw-button" disabled={page===1||busy} onClick={()=>setPage(n=>n-1)}><ChevronLeft size={15}/> Previous</button><span>Page {page} of {data.pagination.totalPages}</span><button className="tw-button" disabled={page>=data.pagination.totalPages||busy} onClick={()=>setPage(n=>n+1)}>Next <ChevronRight size={15}/></button></div>}
        </>}
      </div>
    </CreationSurface>
    {editor&&<TemplateEditor template={editor.template} onClose={()=>setEditor(null)} onSaved={()=>{setEditor(null);setRevision(n=>n+1);}}/>}
  </>;
}

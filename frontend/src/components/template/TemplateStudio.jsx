import {useCallback,useEffect,useRef,useState} from "react";
import {Eye,Columns2,Code2} from "lucide-react";
import {useBlocker} from "react-router-dom";
import toast from "react-hot-toast";
import CreationSurface from "../ui/CreationSurface";
import {api} from "../../utils/api";
import {templateDraft,templateErrors,insertTemplateVariable} from "./templateDraft.js";
import TemplateVariables from "./TemplateVariables.jsx";
import TemplatePreview from "./TemplatePreview.jsx";

export default function TemplateStudio({record,canWrite,onClose,onSaved}){
 const [form,setForm]=useState(()=>templateDraft(record));
 const savedDraft=record?.status==="DRAFT";
 const [errors,setErrors]=useState({}),[saveError,setSaveError]=useState(""),[saving,setSaving]=useState(false);
 const [mode,setMode]=useState("source"),[target,setTarget]=useState("body_html");
 const [initial]=useState(()=>JSON.stringify(templateDraft(record)));
 const lock=useRef(false);
 const formRef=useRef(null),selection=useRef({}),lastField=useRef("name");
 const dirty=JSON.stringify(form)!==initial;
 const shouldBlock=useCallback(({currentLocation,nextLocation})=>(dirty||saving)&&(currentLocation.pathname!==nextLocation.pathname||currentLocation.search!==nextLocation.search||currentLocation.hash!==nextLocation.hash),[dirty,saving]);
 const blocker=useBlocker(shouldBlock);
 useEffect(()=>{
  if(blocker.state==="blocked"){
   if(lock.current||!window.confirm("Discard unsaved template changes?"))blocker.reset();else blocker.proceed();
  }
 },[blocker]);
 useEffect(()=>{
  if(!dirty&&!saving)return;
  const warn=event=>{event.preventDefault();event.returnValue="";};
  window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);
 },[dirty,saving]);
 const requestClose=()=>{
  if(lock.current||saving)return;
  if(dirty&&!window.confirm("Discard unsaved template changes?"))return;
  onClose();
 };
 const change=(key,value)=>{setForm(prev=>({...prev,[key]:value}));setErrors(prev=>({...prev,[key]:undefined}));};
 const handleFieldFocus=event=>{
  const node=event.currentTarget,key=node.name;
  if(key!=="name"){selection.current[key]=[node.selectionStart,node.selectionEnd];setTarget(key);}
  lastField.current=key;
 };
 const handleFieldSelect=event=>{
  const node=event.currentTarget,key=node.name;
  if(key!=="name")selection.current[key]=[node.selectionStart,node.selectionEnd];
 };
 const nodeFor=key=>formRef.current?.elements.namedItem(key);
 const focusField=key=>requestAnimationFrame(()=>{nodeFor(key)?.focus();});
 const insert=token=>{
  if(lock.current||!canWrite)return;
  const node=nodeFor(target),value=form[target];
  const known=selection.current[target];
  const start=known?node?.selectionStart??known[0]:value.length;
  const end=known?node?.selectionEnd??known[1]:start;
  change(target,insertTemplateVariable(value,token,start,end));
  requestAnimationFrame(()=>{node?.focus();node?.setSelectionRange(start+token.length,start+token.length);if(node)selection.current[target]=[node.selectionStart,node.selectionEnd];});
 };
 const field=key=>({id:"template-"+key,name:key,value:form[key],onChange:e=>change(key,e.target.value),"aria-invalid":Boolean(errors[key]),"aria-describedby":errors[key]?"template-error-"+key:undefined});
 const error=key=>errors[key]?<p role="alert" id={"template-error-"+key}>{errors[key]}</p>:null;
 const switchMode=next=>{setMode(next);if(next==="source"&&mode==="preview")focusField(lastField.current);};
 const save=async (event,status="READY")=>{
  event.preventDefault();
  if(lock.current||!canWrite)return;
  const validation=status==="READY"?templateErrors(form):{};setErrors(validation);setSaveError("");
  if(Object.keys(validation).length){setMode("source");focusField(Object.keys(validation)[0]);return;}
  if(status==="DRAFT"&&(record?.is_default||form.is_default)&&!window.confirm("Save as draft and remove its default designation?"))return;
  lock.current=true;setSaving(true);
  try{
   const payload={...form,status,is_default:status==="DRAFT"?false:form.is_default};
   const res=record?await api.put("/api/email-templates/"+record.email_template_id,payload):await api.post("/api/email-templates",payload);
   if(!res.success)throw Error(res.message||"Failed to save template.");
   toast.success(status==="DRAFT"?"Draft saved.":savedDraft?"Template marked ready.":record?"Template updated.":"Template created.");onSaved();
  }catch(err){setSaveError(err.message||"Failed to save template.");}
  finally{lock.current=false;setSaving(false);}
 };
 return <CreationSurface isOpen expanded variant="email-studio" title={record?"Edit template":"New email template"} busy={saving} onClose={requestClose}
  headerActions={<p>Email Template Studio · Saving does not send email</p>}
  footer={<><span className="et-studio-save-state" role="status">{saving?"Saving template…":dirty?"Unsaved changes":"No unsaved changes"}</span><button type="button" className="et-button" disabled={saving} onClick={requestClose}>Cancel</button><button type="button" className="et-button" disabled={saving||!canWrite} onClick={event=>void save(event,"DRAFT")}>Save draft</button><button type="submit" className="et-button et-primary" form="template-form" disabled={saving||!canWrite}>{saving?"Saving…":savedDraft?"Mark ready":record?"Update template":"Create template"}</button></>}>
  <div className="et-studio-toolbar">
   <div className="et-studio-modes" role="group" aria-label="Studio view">
    <button type="button" className="et-button" disabled={saving} aria-pressed={mode==="source"} onClick={()=>switchMode("source")}><Code2 size={16} aria-hidden="true"/> HTML source</button>
    <button type="button" className="et-button" disabled={saving} aria-pressed={mode==="live"} onClick={()=>switchMode("live")}><Columns2 size={16} aria-hidden="true"/> Live preview</button>
    <button type="button" className="et-button" disabled={saving} aria-pressed={mode==="preview"} onClick={()=>switchMode(mode==="preview"?"source":"preview")}><Eye size={16} aria-hidden="true"/> {mode==="preview"?"Return to editing":"Preview draft"}</button>
   </div>
   <span>{savedDraft?"Saved draft · Not available for delivery":"Preview uses sample data only."}</span>
  </div>
  {saveError&&<div role="alert" className="creation-account-error et-studio-error">{saveError}</div>}
  <div className="et-studio-layout" data-mode={mode}>
   <form ref={formRef} id="template-form" onSubmit={event=>void save(event,"READY")} noValidate hidden={mode==="preview"}>
    <fieldset disabled={saving||!canWrite} inert={saving||undefined} className="et-studio-fields">
     <div className="et-studio-main">
      <h3>Template details</h3>
      <div className="creation-field"><label htmlFor="template-name">Template name *</label><input {...field("name")} onFocus={handleFieldFocus} onSelect={handleFieldSelect} data-creation-initial-focus="" aria-required="true" placeholder="e.g. Welcome New Client"/>{error("name")}</div>
      <div className="creation-field"><label htmlFor="template-subject">Subject *</label><input {...field("subject")} onFocus={handleFieldFocus} onSelect={handleFieldSelect} aria-required="true" placeholder="Email subject"/>{error("subject")}</div>
      <h3>Message content</h3>
      <div className="creation-field"><label htmlFor="template-body_html">Email body (HTML) *</label><textarea {...field("body_html")} onFocus={handleFieldFocus} onSelect={handleFieldSelect} aria-required="true" rows={12} className="font-mono" spellCheck={false} placeholder="Enter HTML source"/>{error("body_html")}</div>
      <div className="creation-field"><label htmlFor="template-body_text">Plain text body (optional)</label><textarea {...field("body_text")} onFocus={handleFieldFocus} onSelect={handleFieldSelect} rows={5} placeholder="Plain text fallback for email clients"/></div>
      <label className="template-default"><input type="checkbox" checked={form.is_default} onChange={e=>change("is_default",e.target.checked)}/> Set as default template</label><p className="et-preview-notice">Only ready templates can be default or used for delivery. Saving as draft does not send email.</p>
     </div>
     <aside className="et-studio-variables"><TemplateVariables target={target} onTargetChange={setTarget} onInsert={insert}/></aside>
    </fieldset>
   </form>
   {mode!=="source"&&<div className="et-studio-preview"><TemplatePreview record={form} draft debounceMs={mode==="live"?180:0}/></div>}
  </div>
 </CreationSurface>;
}

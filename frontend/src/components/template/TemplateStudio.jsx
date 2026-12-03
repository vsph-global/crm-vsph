import {useCallback,useEffect,useRef,useState} from "react";
import {Eye,Columns2,Code2,Upload,Download} from "lucide-react";
import {useBlocker} from "react-router-dom";
import toast from "react-hot-toast";
import CreationSurface from "../ui/CreationSurface";
import {api} from "../../utils/api";
import {templateDraft,templateErrors,insertTemplateVariable} from "./templateDraft.js";
import TemplateVariables from "./TemplateVariables.jsx";
import TemplatePreview from "./TemplatePreview.jsx";
import VisualTemplateEditor from "./VisualTemplateEditor.jsx";
import {initialVisualBlocks,readVisualBlocks,renderVisualBlocks,templateSnapshot,hasVisualContent} from "./visualTemplate.js";
import {TEMPLATE_CATEGORIES,readTemplateHtml,downloadTemplateHtml} from "./templateReuse.js";

export default function TemplateStudio({record,canWrite,canCreate=false,onClose,onSaved}){
 const [form,setForm]=useState(()=>templateDraft(record));
 const savedDraft=record?.status==="DRAFT";
 const [errors,setErrors]=useState({}),[saveError,setSaveError]=useState(""),[saving,setSaving]=useState(false);
 const [importing,setImporting]=useState(false),[importMessage,setImportMessage]=useState(""),[importError,setImportError]=useState("");
 const importLock=useRef(false);
 const [mode,setMode]=useState("source"),[target,setTarget]=useState("body_html");
 const [blocks,setBlocks]=useState(null),[visualError,setVisualError]=useState(""),[upgrade,setUpgrade]=useState(null),[visualNotice,setVisualNotice]=useState("");
 const [initial]=useState(()=>JSON.stringify(templateDraft(record)));
 const lock=useRef(false);
 const formRef=useRef(null),selection=useRef({}),lastField=useRef("name");
 const dirty=JSON.stringify(form)!==initial||Boolean(upgrade)||Boolean(visualError);
 const shouldBlock=useCallback(({currentLocation,nextLocation})=>(dirty||saving||importing)&&(currentLocation.pathname!==nextLocation.pathname||currentLocation.search!==nextLocation.search||currentLocation.hash!==nextLocation.hash),[dirty,saving,importing]);
 const blocker=useBlocker(shouldBlock);
 useEffect(()=>{
  if(blocker.state==="blocked"){
   if(lock.current||importLock.current||!window.confirm("Discard unsaved template changes?"))blocker.reset();else blocker.proceed();
  }
 },[blocker]);
 useEffect(()=>{
  if(!dirty&&!saving&&!importing)return;
  const warn=event=>{event.preventDefault();event.returnValue="";};
  window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);
 },[dirty,saving,importing]);
 const requestClose=()=>{
  if(lock.current||saving||importLock.current)return;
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
 const importHtml=async event=>{
  const input=event.currentTarget,file=input.files?.[0];input.value="";
  if(!file||lock.current||importLock.current||!canWrite)return;
  if(form.body_html&&!window.confirm("Replace the current HTML source with this file?"))return;
  importLock.current=true;setImporting(true);setImportError("");setImportMessage("");
  try{const html=await readTemplateHtml(file);change("body_html",html);setImportMessage("HTML imported. Review before saving.");}
  catch(error){setImportError(error.message||"Could not import HTML.");}
  finally{importLock.current=false;setImporting(false);}
 };
 const applyBlocks=next=>{
  setBlocks(next);setVisualError("");setErrors({});
  try{const rendered=renderVisualBlocks(next);setForm(prev=>({...prev,...rendered}));}
  catch(error){setVisualError(error.message);}
 };
 const openVisual=()=>{
  setVisualNotice("");setSaveError("");
  const supported=readVisualBlocks(form);
  if(supported){setBlocks(supported);setVisualError("");setMode("visual");return;}
  if(!form.body_html&&!form.body_text&&!record){setMode("visual");applyBlocks(initialVisualBlocks());return;}
  if(!record||dirty){setVisualNotice("Save your current source as a draft first, then reopen to create a visual copy. Your HTML is unchanged.");return;}
  if(!canCreate){setVisualNotice("Creating a visual upgrade requires template create permission. Your HTML is unchanged.");return;}
  if(!templateSnapshot(record)){setVisualNotice("Reload the template library before creating a visual upgrade.");return;}
  setUpgrade(form);setMode("visual");
  setForm(prev=>({...prev,name:[...prev.name].slice(0,174).join("")+" (visual draft)",is_default:false}));
  applyBlocks(initialVisualBlocks(form.body_text));
 };
 const cancelUpgrade=()=>{if(!upgrade)return;if(!window.confirm("Discard this visual upgrade candidate? The original is unchanged."))return;setForm(upgrade);setUpgrade(null);setBlocks(null);setVisualError("");setSaveError("");setMode("source");};
 const switchMode=next=>{
  if(upgrade)return;
  if(visualError&&!window.confirm("Discard invalid block edits and keep the last valid source?"))return;
  setVisualError("");setMode(next);if(next==="source"&&mode==="preview")focusField(lastField.current);
 };
 const save=async (event,status="READY")=>{
  event.preventDefault();
  if(lock.current||importLock.current||!canWrite||visualError)return;
  if(upgrade){
   if(!canCreate||!blocks?.some(b=>b.type!=="divider"&&b.text?.trim())){setSaveError("Add valid content before saving an upgraded copy.");return;}
   if(!window.confirm("Create a separate non-default draft? The original template and its references will remain unchanged."))return;
   lock.current=true;setSaving(true);setSaveError("");
   try{const res=await api.post("/api/email-templates/"+record.email_template_id+"/visual-upgrade",{...form,expected:templateSnapshot(record)});
    if(!res.success)throw Error(res.message||"Could not save visual copy.");
    toast.success("Visual copy saved as draft. Original preserved.");onSaved();
   }catch(error){setSaveError(error.message||"Could not save visual copy.");}finally{lock.current=false;setSaving(false);}
   return;
  }
  if(status==="READY"&&readVisualBlocks(form,{htmlOnly:true})!==null&&!hasVisualContent(readVisualBlocks(form,{htmlOnly:true}))){setSaveError("Add message content before marking ready.");return;}
  const validation=status==="READY"?templateErrors(form):{};setErrors(validation);setSaveError("");
  if(Object.keys(validation).length){setMode("source");focusField(Object.keys(validation)[0]);return;}
  if(status==="DRAFT"&&(record?.is_default||form.is_default)&&!window.confirm("Save as draft and remove its default designation?"))return;
  lock.current=true;setSaving(true);
  try{
   const payload={...form,status,is_default:status==="DRAFT"?false:form.is_default,...(record&&templateSnapshot(record)?{expected:templateSnapshot(record)}:{})};
   const res=record?await api.put("/api/email-templates/"+record.email_template_id,payload):await api.post("/api/email-templates",payload);
   if(!res.success)throw Error(res.message||"Failed to save template.");
   toast.success(status==="DRAFT"?"Draft saved.":savedDraft?"Template marked ready.":record?"Template updated.":"Template created.");onSaved();
  }catch(err){setSaveError(err.message||"Failed to save template.");}
  finally{lock.current=false;setSaving(false);}
 };
 return <CreationSurface isOpen expanded variant="email-studio" title={record?"Edit template":"New email template"} busy={saving||importing} onClose={requestClose}
  headerActions={<p>Email Template Studio · Saving does not send email</p>}
  footer={<><span className="et-studio-save-state" role="status">{saving?"Saving template…":dirty?"Unsaved changes":"No unsaved changes"}</span><button type="button" className="et-button" disabled={saving||importing} onClick={requestClose}>Cancel</button>{upgrade?<><button type="button" className="et-button" disabled={saving} onClick={cancelUpgrade}>Return to original</button><button type="button" className="et-button et-primary" disabled={saving||!canCreate||Boolean(visualError)} onClick={event=>void save(event,"DRAFT")}>Save upgraded copy as draft</button></>:<><button type="button" className="et-button" disabled={saving||importing||!canWrite||Boolean(visualError)} onClick={event=>void save(event,"DRAFT")}>Save draft</button><button type="submit" className="et-button et-primary" form="template-form" disabled={saving||importing||!canWrite||Boolean(visualError)}>{saving?"Saving…":savedDraft?"Mark ready":record?"Update template":"Create template"}</button></>}</>}>
  <div className="et-studio-toolbar">
   <div className="et-studio-modes" role="group" aria-label="Studio view">
    <button type="button" className="et-button" disabled={saving||importing||Boolean(upgrade)} aria-pressed={mode==="source"} onClick={()=>switchMode("source")}><Code2 size={16} aria-hidden="true"/> HTML source</button>
    <button type="button" className="et-button" disabled={saving||importing||!canWrite||mode==="visual"} aria-pressed={mode==="visual"} onClick={openVisual}>Visual editor</button>
    <button type="button" className="et-button" disabled={saving||importing||Boolean(upgrade)} aria-pressed={mode==="live"} onClick={()=>switchMode("live")}><Columns2 size={16} aria-hidden="true"/> Live preview</button>
    <button type="button" className="et-button" disabled={saving||importing||Boolean(upgrade)} aria-pressed={mode==="preview"} onClick={()=>switchMode(mode==="preview"?"source":"preview")}><Eye size={16} aria-hidden="true"/> {mode==="preview"?"Return to editing":"Preview draft"}</button>
   </div>
   <span>{savedDraft?"Saved draft · Not available for delivery":"Preview uses sample data only."}</span>
  </div>
  {visualNotice&&<p className="et-studio-error" role="status">{visualNotice}</p>}
  {upgrade&&<p className="et-studio-error" role="status">Upgrade preview: the original remains unchanged. The candidate starts from plain text (up to 38 paragraphs); HTML layout, images and links are not converted. Review and edit before creating a separate draft.</p>}
  {saveError&&<div role="alert" className="creation-account-error et-studio-error">{saveError}</div>}
  <div className="et-studio-layout" data-mode={mode}>
   <form ref={formRef} id="template-form" onSubmit={event=>void save(event,"READY")} noValidate hidden={mode==="preview"}>
    <fieldset disabled={saving||importing||!canWrite} inert={(saving||importing)||undefined} className="et-studio-fields">
     <div className="et-studio-main">
      <h3>Template details</h3>
      <div className="creation-field"><label htmlFor="template-name">Template name *</label><input {...field("name")} onFocus={handleFieldFocus} onSelect={handleFieldSelect} data-creation-initial-focus="" aria-required="true" placeholder="e.g. Welcome New Client"/>{error("name")}</div>
      <div className="creation-field"><label htmlFor="template-subject">Subject *</label><input {...field("subject")} onFocus={handleFieldFocus} onSelect={handleFieldSelect} aria-required="true" placeholder="Email subject"/>{error("subject")}</div>
      <div className="creation-field"><label htmlFor="template-category">Category</label><select {...field("category")}>{TEMPLATE_CATEGORIES.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></div>
      {mode==="visual"?<><h3>Visual message content</h3><VisualTemplateEditor blocks={blocks??[]} onChange={applyBlocks} error={visualError}/>{!upgrade&&<label className="template-default"><input type="checkbox" checked={form.is_default} onChange={e=>change("is_default",e.target.checked)}/> Set as default template</label>}</>:<><div className="et-source-heading"><h3>Message content</h3><div className="et-file-actions"><label className="et-button et-import-label"><Upload size={16} aria-hidden="true"/> Import HTML<input type="file" accept=".html,.htm,text/html" aria-label="Import HTML" onChange={importHtml} disabled={saving||importing||!canWrite}/></label><button type="button" className="et-button" onClick={()=>downloadTemplateHtml(form)}><Download size={16} aria-hidden="true"/> Export HTML</button></div></div>
      <p className="et-preview-notice">UTF-8 HTML only, up to 65,535 bytes. Import replaces HTML source only; subject and plain text remain unchanged. Export contains raw HTML, not template metadata.</p>
      {importError&&<p role="alert" className="et-import-error">{importError}</p>}{importMessage&&<p role="status" className="et-preview-notice">{importMessage}</p>}
      <div className="creation-field"><label htmlFor="template-body_html">Email body (HTML) *</label><textarea {...field("body_html")} onFocus={handleFieldFocus} onSelect={handleFieldSelect} aria-required="true" rows={12} className="font-mono" spellCheck={false} placeholder="Enter HTML source"/>{error("body_html")}</div>
      <div className="creation-field"><label htmlFor="template-body_text">Plain text body (optional)</label><textarea {...field("body_text")} onFocus={handleFieldFocus} onSelect={handleFieldSelect} rows={5} placeholder="Plain text fallback for email clients"/></div>
      <label className="template-default"><input type="checkbox" checked={form.is_default} onChange={e=>change("is_default",e.target.checked)}/> Set as default template</label><p className="et-preview-notice">Only ready templates can be default or used for delivery. Saving as draft does not send email.</p></>}
     </div>
     {mode!=="visual"&&<aside className="et-studio-variables"><TemplateVariables target={target} onTargetChange={setTarget} onInsert={insert}/></aside>}
    </fieldset>
   </form>
   {mode!=="source"&&<div className="et-studio-preview">{upgrade&&<section aria-label="Original template comparison"><h3>Before · Original (unchanged)</h3><TemplatePreview record={upgrade}/><button type="button" className="et-button" onClick={()=>downloadTemplateHtml(upgrade)}>Export original HTML</button><h3>After · Proposed draft</h3></section>}{visualError?<p role="status">Fix invalid blocks to update the preview.</p>:<TemplatePreview record={form} draft debounceMs={mode==="live"||mode==="visual"?180:0}/>}</div>}
  </div>
 </CreationSurface>;
}

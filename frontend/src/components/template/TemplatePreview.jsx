import {useEffect,useLayoutEffect,useMemo,useRef,useState} from "react";
import {Monitor,Smartphone,Maximize2,X,RefreshCw,Mail} from "lucide-react";
import {buildEmailPreviewDocument,loadPreviewLogo} from "../contact/emailPreviewDocument.js";
import {prepareTemplatePreview} from "./templatePreviewData.js";

function Choice({label,options,value,onChange}){
 return <div className="et-preview-choice" role="group" aria-label={label}>{options.map(([key,name,Icon])=><button type="button" key={key} aria-pressed={value===key} onClick={()=>onChange(key)}>{Icon&&<Icon size={15} aria-hidden="true"/>}{name}</button>)}</div>;
}
export default function TemplatePreview({record,fullscreen=false,onClose,onExpand,extraActions,draft=false,debounceMs=0}){
 const [device,setDevice]=useState("desktop"),[format,setFormat]=useState("html"),[personalization,setPersonalization]=useState("sample");
 const [attempt,setAttempt]=useState(0),[prepared,setPrepared]=useState(null);
 const dialog=useRef(null),closeButton=useRef(null),retryFocus=useRef(false),statusRef=useRef(null);
 const input=useMemo(()=>({record:{subject:record?.subject,body_html:record?.body_html,body_text:record?.body_text},personalization,attempt}),[record?.subject,record?.body_html,record?.body_text,personalization,attempt]);
 useEffect(()=>{
  const controller=new AbortController();let active=true;
  async function prepare(){
   try{
    const data=prepareTemplatePreview(input.record,input.personalization);
    const logo=await loadPreviewLogo(data.html,controller.signal);
    if(!active)return;
    const srcDoc=data.html.trim()?buildEmailPreviewDocument(data.html,logo):"";
    setPrepared({input,data,srcDoc});
   }catch(error){if(active)setPrepared({input,error:error?.message||"Unable to prepare preview."});}
  }
  // Defer parsing until the UI can paint the loading state; abort stale logo work.
  const timer=setTimeout(()=>void prepare(),debounceMs);
  return ()=>{active=false;clearTimeout(timer);controller.abort();};
 },[input,debounceMs]);
 useLayoutEffect(()=>{
  if(!fullscreen)return;
  const node=dialog.current,trigger=document.activeElement;
  node.showModal();closeButton.current?.focus();
  return ()=>{if(node.open)node.close();if(trigger instanceof HTMLElement&&trigger.isConnected)trigger.focus();};
 },[fullscreen]);
 const result=prepared?.input===input?prepared:null;
 useEffect(()=>{if(result&&retryFocus.current){retryFocus.current=false;statusRef.current?.focus();}},[result]);
 const body=<section className="et-recipient-preview" aria-label={draft?"Draft recipient preview":"Recipient preview"}>
   <header className="et-preview-heading">
    <div><p className="et-preview-kicker">{draft?"Unsaved draft":"Recipient preview"}</p><h2>{record?.name||"Untitled template"}</h2></div>
    <div className="et-preview-actions">{extraActions}{onExpand&&<button type="button" className="et-button" onClick={onExpand}><Maximize2 size={16} aria-hidden="true"/> Full screen</button>}{fullscreen&&<button type="button" ref={closeButton} className="et-icon" aria-label="Close preview" onClick={onClose}><X size={21} aria-hidden="true"/></button>}</div>
   </header>
   <div className="et-preview-controls">
    <Choice label="Preview viewport" options={[["desktop","Desktop",Monitor],["mobile","Mobile",Smartphone]]} value={device} onChange={setDevice}/>
    <Choice label="Preview format" options={[["html","HTML"],["text","Plain text"]]} value={format} onChange={setFormat}/>
    <Choice label="Preview personalization" options={[["sample","Sample values"],["raw","Raw variables"]]} value={personalization} onChange={setPersonalization}/>
   </div>
   <div className="et-preview-meta" ref={statusRef} tabIndex={-1}>
    <span>Subject</span><strong>{result?.data?.subject||"(No subject)"}</strong>
   </div>
   {personalization==="sample"&&<p className="et-preview-notice">Synthetic recipient and sender details. No real contact data is used.</p>}
   {result?.data?.unknown.length>0&&<p className="et-preview-notice" role="status">Unrecognized placeholders retained for inspection: {result.data.unknown.map(k=>"{{"+k+"}}").join(", ")}. Delivery may handle these differently.</p>}
   <div className="et-preview-stage" aria-busy={!result}>
    {!result?<div className="et-preview-state" role="status"><span className="et-spinner" aria-hidden="true"/> Preparing preview…</div>
     :result.error?<div className="et-preview-state"><p role="alert">{result.error}</p><button type="button" className="et-button" onClick={()=>{retryFocus.current=true;setAttempt(v=>v+1);}}><RefreshCw size={16} aria-hidden="true"/> Retry preview</button></div>
     :<article className="et-email-document" data-device={device}>
      {result.data.empty?<div className="et-preview-state"><Mail size={26} aria-hidden="true"/><strong>Empty email</strong><p>Content will appear here as the template is written.</p></div>
       :format==="html"&&result.srcDoc?<iframe className="et-preview-frame" title="Rendered template email" sandbox="" referrerPolicy="no-referrer" srcDoc={result.srcDoc}/>
       :<div className="et-preview-text">{format==="text"&&result.data.generatedText&&<p className="et-preview-notice">Approximate text fallback from HTML.</p>}<pre>{result.data.text||"(No plain-text content)"}</pre></div>}
     </article>}
   </div>
   <p className="et-preview-notice">Preview only · Email clients may render differently. External images, links and interactive content are disabled; the bundled VSPH logo is shown when available.</p>
 </section>;
 return fullscreen?<dialog ref={dialog} className="et-preview-dialog et-workspace" aria-label="Full-screen recipient preview" onCancel={e=>{e.preventDefault();onClose();}}>{body}</dialog>:body;
}

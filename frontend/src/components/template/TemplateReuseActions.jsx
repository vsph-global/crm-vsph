import {MoreHorizontal,Copy,Download} from "lucide-react";
import {useEffect,useId,useRef,useState} from "react";
import {downloadTemplateHtml} from "./templateReuse.js";
export default function TemplateReuseActions({record,canDuplicate,busy,onDuplicate}){
 const [open,setOpen]=useState(false),root=useRef(null),trigger=useRef(null),id=useId();
 useEffect(()=>{
  if(!open)return;
  const outside=e=>{if(!root.current?.contains(e.target))setOpen(false);};
  document.addEventListener("pointerdown",outside);
  return()=>document.removeEventListener("pointerdown",outside);
 },[open]);
 const close=()=>{setOpen(false);trigger.current?.focus();};
 return <div ref={root} className="et-reuse-actions" onKeyDown={e=>{if(e.key==="Escape"&&open){e.stopPropagation();close();}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}}>
  <button ref={trigger} type="button" className="et-icon" aria-label={"More actions for "+record.name} aria-expanded={open} aria-controls={id} onClick={()=>setOpen(v=>!v)}><MoreHorizontal size={19} aria-hidden="true"/></button>
  {open&&<div id={id} className="et-reuse-menu" role="group" aria-label={"Reuse "+record.name}>
   {canDuplicate&&<button type="button" disabled={busy} onClick={()=>{close();void onDuplicate(record);}}><Copy size={16} aria-hidden="true"/> Duplicate as draft</button>}
   <button type="button" onClick={()=>{downloadTemplateHtml(record);close();}}><Download size={16} aria-hidden="true"/> Export HTML</button>
  </div>}
 </div>;
}

import {useEffect,useRef,useState} from "react";
import {Check,Copy,Plus,Search} from "lucide-react";
import toast from "react-hot-toast";
import {searchTemplateVariables,VARIABLE_FIELDS} from "./templateVariables.js";

export default function TemplateVariables({target,onTargetChange,onInsert}){
 const [query,setQuery]=useState(""),[copied,setCopied]=useState(null);
 const timer=useRef(null),generation=useRef(0);
 useEffect(()=>()=>{clearTimeout(timer.current);generation.current++;},[]);
 const groups=searchTemplateVariables(query);
 const copy=async key=>{
  const current=++generation.current;
  try{
   await navigator.clipboard.writeText(key);
   if(current!==generation.current)return;
   clearTimeout(timer.current);setCopied(key);
   timer.current=setTimeout(()=>setCopied(null),1400);
   toast.success("Variable copied.");
  }catch{if(current===generation.current)toast.error("Unable to copy. Select the variable text to copy it manually.");}
 };
 return <section className="et-variables-content" aria-label="Template variables">
  <h2>{onInsert?"Insert variable":"Template variables"}</h2>
  <p>{onInsert?"Choose the destination, then insert at the current selection.":"Copy a placeholder to personalize email content."}</p>
  {onInsert&&<label className="et-variable-target"><span>Insert into</span><select aria-label="Insert variable into" value={target} onChange={e=>onTargetChange(e.target.value)}>{VARIABLE_FIELDS.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>}
  <label className="et-search et-variable-search"><Search size={15} aria-hidden="true"/><input type="search" aria-label="Find a variable" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a variable…"/></label>
  {groups.length===0&&<p role="status">No matching variables.</p>}
  {groups.map(group=><div key={group.name} className="et-variable-group"><h3>{group.name}</h3>{group.items.map(([key,label])=>{
   const token="{{"+key+"}}";
   return <div className="et-variable-row" key={key}>{onInsert?<button type="button" className="et-variable-insert" aria-label={"Insert "+label} onClick={()=>onInsert(token)}><span><span>{label}</span><code>{token}</code></span><Plus size={15} aria-hidden="true"/></button>:<div><span>{label}</span><code>{token}</code></div>}<button type="button" className="et-icon" aria-label={"Copy "+label} title={copied===token?"Copied":"Copy "+label} onClick={()=>copy(token)}>{copied===token?<Check size={16} aria-hidden="true"/>:<Copy size={16} aria-hidden="true"/>}</button></div>;
  })}</div>)}
  <span className="sr-only" role="status">{copied?"Variable copied.":""}</span>
 </section>;
}

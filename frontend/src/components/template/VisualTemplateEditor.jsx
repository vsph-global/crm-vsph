import {useState} from "react";
import {BLOCK_TYPES,newVisualBlock} from "./visualTemplate.js";
import {searchTemplateVariables} from "./templateVariables.js";

export default function VisualTemplateEditor({blocks,onChange,error}){
 const [type,setType]=useState("paragraph");
 const [token,setToken]=useState("{{contact_firstname}}");
 const update=(index,key,value)=>onChange(blocks.map((block,i)=>i===index?{...block,[key]:value}:block));
 const move=(index,offset)=>{const next=[...blocks];[next[index],next[index+offset]]=[next[index+offset],next[index]];onChange(next);};
 return <section className="et-visual-editor" aria-label="Visual content blocks">
  <p className="et-preview-notice">Controlled text and fixed HTTPS links. External images are blocked in recipient preview. HTML and plain text are generated together.</p>
  <div className="et-visual-add"><label>Block type <select aria-label="Block type" value={type} onChange={e=>setType(e.target.value)}>{BLOCK_TYPES.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><button type="button" className="et-button" disabled={blocks.length>=40} onClick={()=>onChange([...blocks,newVisualBlock(type)])}>Add block</button></div>
  <label className="et-visual-token">Personalization <select aria-label="Block personalization variable" value={token} onChange={e=>setToken(e.target.value)}>{searchTemplateVariables().flatMap(g=>g.items).map(([key,label])=><option key={key} value={"{{"+key+"}}"}>{label}</option>)}</select></label>
  {error&&<p role="alert" className="et-import-error">{error}</p>}
  {blocks.map((block,index)=><section key={index} className="et-visual-block" aria-label={"Block "+(index+1)+" "+BLOCK_TYPES.find(([key])=>key===block.type)[1]}>
   <header><strong>{index+1}. {BLOCK_TYPES.find(([key])=>key===block.type)[1]}</strong><div><button type="button" className="et-button" aria-label={"Move block "+(index+1)+" up"} disabled={index===0} onClick={()=>move(index,-1)}>↑</button><button type="button" className="et-button" aria-label={"Move block "+(index+1)+" down"} disabled={index===blocks.length-1} onClick={()=>move(index,1)}>↓</button><button type="button" className="et-button et-danger" aria-label={"Remove block "+(index+1)} onClick={()=>onChange(blocks.filter((_,i)=>i!==index))}>Remove</button></div></header>
   {block.type!=="divider"&&<label className="creation-field"><span>{block.type==="image"?"Alternative text":"Block text"}</span><textarea aria-label={"Block "+(index+1)+" text"} rows={block.type==="paragraph"||block.type==="signature"?3:2} value={block.text} onChange={e=>update(index,"text",e.target.value)}/></label>}
   {(block.type==="image"||block.type==="cta")&&<label className="creation-field"><span>HTTPS URL</span><input aria-label={"Block "+(index+1)+" URL"} value={block.url} onChange={e=>update(index,"url",e.target.value)}/></label>}
   {block.type!=="divider"&&block.type!=="image"&&<button type="button" className="et-button" onClick={()=>update(index,"text",block.text+token)}>Append variable to block {index+1}</button>}
  </section>)}
  {!blocks.length&&<p>No blocks yet. Add content to begin.</p>}
 </section>;
}

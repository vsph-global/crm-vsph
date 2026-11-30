import { useEffect, useId, useRef, useState } from "react";
import { Filter, ArrowDownUp, X } from "lucide-react";
import { api } from "../../utils/api";
import { STAGES, stageLabel } from "./opportunityListUtils.mjs";

const sorts=[["created_desc","Newest first"],["created_asc","Oldest first"],["name_asc","Name A–Z"],["name_desc","Name Z–A"],["updated_desc","Last updated"],["close_asc","Close date ↑"],["close_desc","Close date ↓"]];
const fields={stage:"Stage",account:"Account",owner:"Owner",closeFrom:"Close from",closeTo:"Close to"};
function LinkedFilter({kind,value,label,onChange}){
  const [search,setSearch]=useState(""),[result,setResult]=useState(null),[retry,setRetry]=useState(0);
  const query=search.trim(),key=JSON.stringify([query,retry]),current=result?.key===key?result:null;
  useEffect(()=>{
    let active=true;
    const timer=setTimeout(async()=>{
      try{
        const params=new URLSearchParams({kind,search:query});
        const response=await api.get("/api/opportunities/filter-options?"+params);
        if(!response?.success||!Array.isArray(response.data))throw Error("Invalid options");
        if(active)setResult({key,options:response.data,hasMore:response.hasMore});
      }catch{if(active)setResult({key,error:true});}
    },200);
    return()=>{active=false;clearTimeout(timer);};
  },[kind,query,key]);
  const field=fields[kind],options=current?.options||[];
  const missing=value&&value!=="me"&&value!=="unset"&&!options.some(item=>item.id===value);
  return <div className="cl-linked-filter">
    <label>{field}<input type="search" maxLength={200} aria-label={"Search "+field.toLowerCase()+" options"} placeholder={"Find "+field.toLowerCase()+"…"} value={search} onChange={event=>setSearch(event.target.value)}/></label>
    <select aria-label={"Filter by "+field.toLowerCase()} value={value} onChange={event=>{const id=event.target.value;onChange(id,options.find(item=>item.id===id)?.label||"");}}>
      <option value="">Any {field.toLowerCase()}</option>
      {kind==="owner"?<option value="me">Me</option>:<option value="unset">Not set</option>}
      {missing&&<option value={value}>{label||"Selected "+field.toLowerCase()}</option>}
      {options.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
    </select>
    {!current?<span className="cl-muted" role="status">Loading options…</span>:current.error?<span className="cl-muted" role="alert">Options unavailable. <button type="button" className="cl-filter-retry" onClick={()=>setRetry(n=>n+1)}>Retry</button></span>:current.hasMore?<span className="cl-muted">Search for more options.</span>:null}
  </div>;
}
function EnumFilter({field,value,onChange,values,format}){
  return <label>{fields[field]}<select aria-label={"Filter by "+fields[field].toLowerCase()} value={value} onChange={event=>onChange(event.target.value)}>
    <option value="">Any</option>{field==="stage"&&<option value="unset">Not set</option>}
    {values.map(item=><option key={item} value={item}>{format(item)}</option>)}
  </select></label>;
}
export default function OpportunityListFilters({filters,labels,sort,onFilter,onSort,onReset,disabled,searchControl,canViewAccounts}){
  const [open,setOpen]=useState(false);
  const panelId=useId(),trigger=useRef(null);
  const mine=filters.owner==="me";
  const active=Object.entries(filters).filter(([key,value])=>value&&!(key==="owner"&&value==="me"));
  const label=(key,value)=>value==="unset"?"Not set":key==="stage"?stageLabel(value):key==="closeFrom"||key==="closeTo"?value:labels[key]||"Selected "+fields[key].toLowerCase();
  const dismiss=()=>{setOpen(false);trigger.current?.focus();};
  return <div className="cl-discovery">
    <div className="cl-discovery-bar"><div className="cl-views" role="group" aria-label="Opportunity views" data-mine={mine}>
      <span className="cl-view-indicator" aria-hidden="true"/>
      <button type="button" aria-pressed={!mine} disabled={disabled} onClick={()=>onFilter("owner","")}>All opportunities</button>
      <button type="button" aria-pressed={mine} disabled={disabled} onClick={()=>onFilter("owner","me")}>My opportunities</button>
    </div></div>
    <div className="cl-toolbar">{searchControl}<div className="cl-discovery-actions">
      <button ref={trigger} type="button" className="cl-button" aria-expanded={open} aria-controls={panelId} disabled={disabled} onClick={()=>setOpen(value=>!value)}><Filter size={16} aria-hidden="true"/> Filter{active.length>0&&<span className="cl-filter-count">{active.length}</span>}</button>
      <div className="cl-sort"><ArrowDownUp size={16} aria-hidden="true"/><select aria-label="Sort opportunities" disabled={disabled} value={sort} onChange={event=>onSort(event.target.value)}>{sorts.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></div>
    </div></div>
    <div id={panelId} className="cl-filter-reveal" data-open={open} inert={!open}><div className="cl-filter-inner">{open&&<fieldset className="cl-filter-panel" disabled={disabled} onKeyDown={event=>{if(event.key==="Escape")dismiss();}}>
      <legend className="cl-sr">Opportunity filters</legend>
      <EnumFilter field="stage" value={filters.stage} values={Object.keys(STAGES)} format={stageLabel} onChange={value=>onFilter("stage",value)}/>
      {canViewAccounts&&<LinkedFilter kind="account" value={filters.account} label={labels.account} onChange={(value,name)=>onFilter("account",value,name)}/>}
      <label>Close from<input type="date" aria-label="Close from" value={filters.closeFrom} max={filters.closeTo||undefined} onChange={event=>onFilter("closeFrom",event.target.value)}/></label>
      <label>Close to<input type="date" aria-label="Close to" value={filters.closeTo} min={filters.closeFrom||undefined} onChange={event=>onFilter("closeTo",event.target.value)}/></label>
      <LinkedFilter kind="owner" value={filters.owner} label={labels.owner} onChange={(value,name)=>onFilter("owner",value,name)}/>
    </fieldset>}</div></div>
    {active.length>0&&<div className="cl-active-filters" aria-label="Active filters">
      {active.map(([key,value])=><span key={key} className="cl-filter-chip-wrap"><button type="button" className="cl-filter-chip" disabled={disabled} aria-label={"Remove "+fields[key]+" filter"} onClick={()=>{onFilter(key,"");trigger.current?.focus();}}>{fields[key]}: {label(key,value)}<X size={14} aria-hidden="true"/></button></span>)}
      <button type="button" className="cl-filter-retry" disabled={disabled} onClick={()=>{onReset();trigger.current?.focus();}}>Clear filters</button>
    </div>}
  </div>;
}

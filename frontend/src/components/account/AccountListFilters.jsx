import { useEffect, useId, useRef, useState } from "react";
import { Filter, ArrowDownUp, X } from "lucide-react";
import { api } from "../../utils/api";
import { accountTypeLabel, accountStatusLabel } from "./accountListUtils.mjs";

const types=["CUSTOMER","PROSPECT","PARTNER","RESELLER","DISTRIBUTOR","COMPETITER"];
const statuses=["ACTIVE","INACTIVE"];
const sorts=[["created_desc","Newest first"],["created_asc","Oldest first"],["name_asc","Name A–Z"],["name_desc","Name Z–A"],["updated_desc","Last updated"]];
const fields={status:"Status",type:"Type",industry:"Industry",owner:"Owner"};
function LinkedFilter({kind,value,label,onChange}){
  const [search,setSearch]=useState(""),[result,setResult]=useState(null),[retry,setRetry]=useState(0);
  const query=search.trim(),key=JSON.stringify([query,retry]),current=result?.key===key?result:null;
  useEffect(()=>{
    let active=true;
    const timer=setTimeout(async()=>{
      try{
        const params=new URLSearchParams({kind,search:query});
        const response=await api.get("/api/accounts/filter-options?"+params);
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
    <option value="">Any</option>{field==="type"&&<option value="unset">Not set</option>}
    {values.map(item=><option key={item} value={item}>{format(item)}</option>)}
  </select></label>;
}
export default function AccountListFilters({filters,labels,sort,onFilter,onSort,onReset,disabled,searchControl}){
  const [open,setOpen]=useState(false);
  const panelId=useId(),trigger=useRef(null);
  const mine=filters.owner==="me";
  const active=Object.entries(filters).filter(([key,value])=>value&&!(key==="owner"&&value==="me"));
  const label=(key,value)=>value==="unset"?"Not set":key==="type"?accountTypeLabel(value):key==="status"?accountStatusLabel(value):labels[key]||"Selected "+fields[key].toLowerCase();
  const dismiss=()=>{setOpen(false);trigger.current?.focus();};
  return <div className="cl-discovery">
    <div className="cl-discovery-bar"><div className="cl-views" role="group" aria-label="Account views" data-mine={mine}>
      <span className="cl-view-indicator" aria-hidden="true"/>
      <button type="button" aria-pressed={!mine} disabled={disabled} onClick={()=>onFilter("owner","")}>All accounts</button>
      <button type="button" aria-pressed={mine} disabled={disabled} onClick={()=>onFilter("owner","me")}>My accounts</button>
    </div></div>
    <div className="cl-toolbar">{searchControl}<div className="cl-discovery-actions">
      <button ref={trigger} type="button" className="cl-button" aria-expanded={open} aria-controls={panelId} disabled={disabled} onClick={()=>setOpen(value=>!value)}><Filter size={16} aria-hidden="true"/> Filter{active.length>0&&<span className="cl-filter-count">{active.length}</span>}</button>
      <div className="cl-sort"><ArrowDownUp size={16} aria-hidden="true"/><select aria-label="Sort accounts" disabled={disabled} value={sort} onChange={event=>onSort(event.target.value)}>{sorts.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></div>
    </div></div>
    <div id={panelId} className="cl-filter-reveal" data-open={open} inert={!open}><div className="cl-filter-inner">{open&&<fieldset className="cl-filter-panel" disabled={disabled} onKeyDown={event=>{if(event.key==="Escape")dismiss();}}>
      <legend className="cl-sr">Account filters</legend>
      <EnumFilter field="status" value={filters.status} values={statuses} format={accountStatusLabel} onChange={value=>onFilter("status",value)}/>
      <EnumFilter field="type" value={filters.type} values={types} format={accountTypeLabel} onChange={value=>onFilter("type",value)}/>
      <LinkedFilter kind="industry" value={filters.industry} label={labels.industry} onChange={(value,name)=>onFilter("industry",value,name)}/>
      <LinkedFilter kind="owner" value={filters.owner} label={labels.owner} onChange={(value,name)=>onFilter("owner",value,name)}/>
    </fieldset>}</div></div>
    {active.length>0&&<div className="cl-active-filters" aria-label="Active filters">
      {active.map(([key,value])=><span key={key} className="cl-filter-chip-wrap"><button type="button" className="cl-filter-chip" disabled={disabled} aria-label={"Remove "+fields[key]+" filter"} onClick={()=>{onFilter(key,"");trigger.current?.focus();}}>{fields[key]}: {label(key,value)}<X size={14} aria-hidden="true"/></button></span>)}
      <button type="button" className="cl-filter-retry" disabled={disabled} onClick={()=>{onReset();trigger.current?.focus();}}>Clear filters</button>
    </div>}
  </div>;
}

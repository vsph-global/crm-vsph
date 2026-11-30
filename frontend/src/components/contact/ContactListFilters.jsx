import { useEffect, useRef, useState } from "react";
import { Filter, ArrowDownUp, X } from "lucide-react";
import { api } from "../../utils/api";
import { humanize } from "./contactWorkspaceUtils.js";

const stages=["NEW","CONTACTED","QUALIFIED","CUSTOMER","DISQUALIFIED"];
const calls=["RINGING","PITCH_DONE","NOT_INTERESTED","NOT_RELEVANT","LEFT_ORGANIZATION","NOT_AVAILABLE","CONNECTED","NOT_CONNECTED","WRONG_NUMBER","DNC"];
const sorts=[["created_desc","Newest first"],["created_asc","Oldest first"],["name_asc","Name A–Z"],["name_desc","Name Z–A"],["updated_desc","Last updated"]];
const fields={owner:"Owner",relationshipStage:"Relationship",callStatus:"Call status",account:"Account",followup:"Follow-up"};

function LinkedFilter({kind,value,label,onChange}) {
  const [search,setSearch]=useState("");
  const [result,setResult]=useState(null);
  const [retry,setRetry]=useState(0);
  const query=search.trim();
  const key=JSON.stringify([query,retry]);
  const current=result?.key===key?result:null;
  useEffect(()=>{
    let active=true;
    const timer=setTimeout(async()=>{
      try {
        const params=new URLSearchParams({kind,search:query});
        const response=await api.get("/api/contacts/filter-options?"+params);
        if(!response?.success||!Array.isArray(response.data))throw Error("Invalid options");
        if(active)setResult({key,options:response.data,hasMore:response.hasMore});
      }catch{if(active)setResult({key,error:true});}
    },200);
    return()=>{active=false;clearTimeout(timer);};
  },[kind,query,key]);
  const owner=kind==="owner",field=owner?"Owner":"Account";
  const options=current?.options||[];
  const selected=value&&value!=="me"&&value!=="unset"&&!options.some(item=>item.id===value);
  return <div className="cl-linked-filter">
    <label>{field}<input type="search" maxLength={200} aria-label={"Search "+field.toLowerCase()+" options"} placeholder={"Find "+field.toLowerCase()+"…"} value={search} onChange={event=>setSearch(event.target.value)}/></label>
    <select aria-label={"Filter by "+field.toLowerCase()} value={value} onChange={event=>{const id=event.target.value;onChange(id,options.find(item=>item.id===id)?.label||"");}}>
      <option value="">Any {field.toLowerCase()}</option>
      {owner&&<option value="me">Me</option>}
      <option value="unset">{owner?"Unassigned":"Not linked"}</option>
      {selected&&<option value={value}>{label||"Selected "+field.toLowerCase()}</option>}
      {options.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
    </select>
    {!current?<span className="cl-muted" role="status">Loading options…</span>:current.error?<span className="cl-muted" role="alert">Options unavailable. <button type="button" className="cl-filter-retry" onClick={()=>setRetry(n=>n+1)}>Retry</button></span>:current.hasMore?<span className="cl-muted">Search for more options.</span>:null}
  </div>;
}

function EnumFilter({field,value,onChange,values}) {
  return <label>{fields[field]}<select aria-label={"Filter by "+fields[field].toLowerCase()} value={value} onChange={e=>onChange(e.target.value)}>
    <option value="">Any</option><option value="unset">Not set</option>
    {values.map(item=><option key={item} value={item}>{humanize(item)}</option>)}
  </select></label>;
}

export default function ContactListFilters({filters,labels,sort,onFilter,onSort,onReset,disabled,canViewTasks,searchControl}) {
  const [open,setOpen]=useState(false);
  const [visited,setVisited]=useState(false);
  const [leaving,setLeaving]=useState({});
  const timers=useRef({}),filterButton=useRef(null);
  useEffect(()=>{const pending=timers.current;return()=>Object.values(pending).forEach(clearTimeout);},[]);
  const active=Object.entries(filters).filter(([key,value])=>value&&!((key==="owner"&&value==="me")||key==="followup"));
  const mine=filters.owner==="me";
  const remove=(key,value)=>{
    clearTimeout(timers.current[key]);
    setLeaving(prev=>({...prev,[key]:{value,label:label(key,value)}}));
    onFilter(key,"");filterButton.current?.focus();
    timers.current[key]=setTimeout(()=>setLeaving(prev=>{const next={...prev};delete next[key];return next;}),140);
  };
  const label=(key,value)=>value==="unset"?(key==="owner"?"Unassigned":key==="account"?"Not linked":"Not set"):labels[key]||humanize(value);
  return <div className="cl-discovery">
    <div className="cl-discovery-bar">
      <div className="cl-views" role="group" aria-label="Contact views" data-mine={mine}>
        <span className="cl-view-indicator" aria-hidden="true"/>
        <button type="button" aria-pressed={!mine} disabled={disabled} onClick={()=>onFilter("owner","")}>All contacts</button>
        <button type="button" aria-pressed={mine} disabled={disabled} onClick={()=>onFilter("owner","me")}>My contacts</button>
      </div>
        {canViewTasks&&<button type="button" className="cl-due-filter" aria-pressed={filters.followup==="due"} disabled={disabled} title="Open assigned or visible tasks due at or before now" onClick={()=>onFilter("followup",filters.followup==="due"?"":"due")}>Follow-up due</button>}
    </div>
    <div className="cl-toolbar">
      {searchControl}
      <div className="cl-discovery-actions">
        <button ref={filterButton} type="button" className="cl-button" aria-expanded={open} aria-controls="cl-filter-panel" disabled={disabled} onClick={()=>{setVisited(true);setOpen(v=>!v);}}><Filter size={16} aria-hidden="true"/> Filter{active.length>0&&<span className="cl-filter-count">{active.length}</span>}</button>
        <div className="cl-sort"><ArrowDownUp size={16} aria-hidden="true"/><select aria-label="Sort contacts" disabled={disabled} value={sort} onChange={e=>onSort(e.target.value)}>{sorts.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></div>
      </div>
    </div>
    <div id="cl-filter-panel" className="cl-filter-reveal" data-open={open} inert={!open}><div className="cl-filter-inner">{visited&&<fieldset className="cl-filter-panel" disabled={disabled||!open} onKeyDown={event=>{if(event.key==="Escape"){setOpen(false);filterButton.current?.focus();}}}>
      <legend className="cl-sr">Contact filters</legend>
      <EnumFilter field="relationshipStage" value={filters.relationshipStage} values={stages} onChange={v=>onFilter("relationshipStage",v)}/>
      <EnumFilter field="callStatus" value={filters.callStatus} values={calls} onChange={v=>onFilter("callStatus",v)}/>
      <LinkedFilter kind="owner" value={filters.owner} label={labels.owner} onChange={(v,l)=>onFilter("owner",v,l)}/>
      <LinkedFilter kind="account" value={filters.account} label={labels.account} onChange={(v,l)=>onFilter("account",v,l)}/>
    </fieldset>}</div></div>
    {(active.length>0||Object.keys(leaving).length>0)&&<div className="cl-active-filters" aria-label="Active filters">
      {Object.keys(fields).filter(key=>active.some(([k])=>k===key)||leaving[key]).map(key=>{
        const item=active.find(([k])=>k===key), exiting=!item;
        return <span key={key} className="cl-filter-chip-wrap" data-leaving={exiting} aria-hidden={exiting||undefined}><button type="button" className="cl-filter-chip" disabled={disabled||exiting} aria-label={"Remove "+fields[key]+" filter"} onClick={()=>remove(key,item[1])}>{fields[key]}: {item?label(key,item[1]):leaving[key].label}<X size={14} aria-hidden="true"/></button></span>;
      })}
      {active.length>0&&<button type="button" className="cl-filter-retry" disabled={disabled} onClick={()=>{for(const [key,value] of active)remove(key,value);onReset();filterButton.current?.focus();}}>Clear filters</button>}
    </div>}
  </div>;
}

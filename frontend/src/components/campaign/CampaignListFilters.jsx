import {useEffect,useId,useRef,useState} from "react";
import {Filter,ArrowDownUp,X} from "lucide-react";
import {api} from "../../utils/api";
const sorts=[["created_desc","Newest first"],["created_asc","Oldest first"],["name_asc","Name A–Z"],["name_desc","Name Z–A"],["updated_desc","Last updated"]];
const fields={owner:"Owner",dateFrom:"Created from",dateTo:"Created to"};
function OwnerFilter({value,label,onChange,scoped}){
  const [search,setSearch]=useState(""),[result,setResult]=useState(null),[retry,setRetry]=useState(0);
  const query=search.trim(),key=JSON.stringify([query,retry]),current=result?.key===key?result:null;
  useEffect(()=>{
    if(!scoped)return;
    let active=true;
    const timer=setTimeout(async()=>{
      try{
        const response=await api.get("/api/campaigns/owner-options?"+new URLSearchParams({search:query}));
        if(!response?.success||!Array.isArray(response.data)||response.data.some(item=>!item||typeof item.id!=="string"||typeof item.label!=="string"))throw Error("Invalid options");
        if(active)setResult({key,options:response.data,hasMore:response.hasMore===true});
      }catch{if(active)setResult({key,error:true});}
    },200);
    return()=>{active=false;clearTimeout(timer);};
  },[query,key,scoped]);
  const options=current?.options||[],missing=value&&!["me","unset"].includes(value)&&!options.some(item=>item.id===value);
  return <div className="cl-linked-filter">
    {scoped&&<label>Find owner<input type="search" maxLength={200} aria-label="Search owner options" placeholder="Search owners…" value={search} onChange={event=>setSearch(event.target.value)}/></label>}
    <label>Owner<select aria-label="Filter by owner" value={value} onChange={event=>{const id=event.target.value;onChange(id,options.find(item=>item.id===id)?.label||"");}}>
      <option value="">Any owner</option><option value="me">Me</option><option value="unset">Unassigned</option>
      {missing&&<option value={value}>{label||"Selected owner"}</option>}
      {options.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
    </select></label>
    {scoped&&(!current?<span role="status" className="cl-muted">Loading options…</span>:current.error?<span role="alert" className="cl-muted">Options unavailable. <button type="button" className="cl-filter-retry" onClick={()=>setRetry(n=>n+1)}>Retry</button></span>:current.hasMore?<span className="cl-muted">Search for more options.</span>:null)}
  </div>;
}
export default function CampaignListFilters({filters,ownerLabel,sort,onFilter,onSort,onReset,disabled,searchControl,dateError,scoped}){
  const [open,setOpen]=useState(false);
  const panelId=useId(),dateErrorId=useId(),trigger=useRef(null);
  const mine=filters.owner==="me";
  const active=Object.entries(filters).filter(([key,value])=>value&&!(key==="owner"&&value==="me"));
  const label=(key,value)=>key!=="owner"?value:value==="unset"?"Unassigned":ownerLabel||"Selected owner";
  const dismiss=()=>{setOpen(false);trigger.current?.focus();};
  return <div className="cl-discovery">
    <div className="cl-discovery-bar"><div className="cl-views cm-views" role="group" aria-label="Campaign views" data-mine={mine}><span className="cl-view-indicator" aria-hidden="true"/>
      <button type="button" aria-pressed={!mine} disabled={disabled} onClick={()=>onFilter("owner","")}>All campaigns</button>
      <button type="button" aria-pressed={mine} disabled={disabled} onClick={()=>onFilter("owner","me")}>My campaigns</button>
    </div></div>
    <div className="cl-toolbar">{searchControl}<div className="cl-discovery-actions">
      <button ref={trigger} type="button" className="cl-button" aria-label="Filter" aria-expanded={open} aria-controls={panelId} disabled={disabled} onClick={()=>setOpen(v=>!v)}><Filter size={16} aria-hidden="true"/> Filter{active.length>0&&<span className="cl-filter-count" aria-hidden="true">{active.length}</span>}</button>
      <div className="cl-sort"><ArrowDownUp size={16} aria-hidden="true"/><select aria-label="Sort campaigns" disabled={disabled} value={sort} onChange={event=>onSort(event.target.value)}>{sorts.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></div>
    </div></div>
    <div id={panelId} className="cl-filter-reveal" data-open={open} inert={!open}><div className="cl-filter-inner">{open&&<fieldset className="cl-filter-panel cm-filter-panel" disabled={disabled} onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();dismiss();}}}>
      <legend className="cl-sr">Campaign filters</legend>
      <OwnerFilter value={filters.owner} label={ownerLabel} onChange={(value,name)=>onFilter("owner",value,name)} scoped={scoped}/>
      {["dateFrom","dateTo"].map(key=><label key={key}>{fields[key]} (UTC)<input type="date" min="1000-01-01" max="9999-12-30" aria-label={fields[key]} aria-invalid={Boolean(dateError)} aria-describedby={dateError?dateErrorId:undefined} value={filters[key]} onChange={event=>onFilter(key,event.target.value)}/></label>)}
      {dateError&&<p id={dateErrorId} className="cm-date-error">{dateError}</p>}
    </fieldset>}</div></div>
    {active.length>0&&<div className="cl-active-filters" aria-label="Active filters">{active.map(([key,value])=><button key={key} type="button" className="cl-filter-chip" disabled={disabled} aria-label={"Remove "+fields[key]+" filter"} onClick={()=>{onFilter(key,"");trigger.current?.focus();}}>{fields[key]}: {label(key,value)}<X size={14} aria-hidden="true"/></button>)}<button type="button" className="cl-filter-retry" disabled={disabled} onClick={()=>{onReset();trigger.current?.focus();}}>Clear filters</button></div>}
  </div>;
}

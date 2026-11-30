import {useId,useRef,useState} from "react";
import {Filter,ArrowDownUp,X} from "lucide-react";
import {projectLabel,projectDateLabel} from "./projectListUtils.mjs";

const sorts=[["created_desc","Newest first"],["created_asc","Oldest first"],["name_asc","Name A–Z"],["name_desc","Name Z–A"],["date_asc","Project date · earliest"],["date_desc","Project date · latest"],["updated_desc","Last updated"]];
const fields={status:"Status",type:"Type",location:"Location",dateFrom:"From date",dateTo:"To date"};
function EnumFilter({field,value,values,onChange}){
  return <label>{fields[field]}<select aria-label={"Filter by "+field} value={value} onChange={event=>onChange(field,event.target.value)}>
    <option value="">Any</option><option value="unset">Not set</option>
    {values.map(item=><option key={item} value={item}>{projectLabel(item)}</option>)}
  </select></label>;
}
export default function ProjectListFilters({filters,sort,onFilter,onSort,onReset,disabled,searchControl,dateError}){
  const [open,setOpen]=useState(false);
  const panelId=useId(),trigger=useRef(null),dateErrorId=useId();
  const active=Object.entries(filters).filter(([,value])=>Boolean(value));
  const dismiss=()=>{setOpen(false);trigger.current?.focus();};
  const label=(key,value)=>key==="type"||key==="status"?projectLabel(value):key==="dateFrom"||key==="dateTo"?projectDateLabel(value):value;
  return <div className="cl-discovery">
    <div className="cl-discovery-bar"><div className="cl-views pl-views" role="group" aria-label="Project views" data-status={filters.status}>
      <span className="cl-view-indicator" aria-hidden="true"/>
      {[["","All projects"],["ACTIVE","Active"],["INACTIVE","Inactive"]].map(([value,name])=><button key={value} type="button" aria-pressed={filters.status===value} disabled={disabled} onClick={()=>onFilter("status",value)}>{name}</button>)}
    </div></div>
    <div className="cl-toolbar">{searchControl}<div className="cl-discovery-actions">
      <button ref={trigger} type="button" className="cl-button" aria-label="Filter" aria-description={active.length?active.length+(active.length===1?" active filter":" active filters"):undefined} aria-expanded={open} aria-controls={panelId} disabled={disabled} onClick={()=>setOpen(value=>!value)}><Filter size={16} aria-hidden="true"/> Filter{active.length>0&&<span className="cl-filter-count" aria-hidden="true">{active.length}</span>}</button>
      <div className="cl-sort"><ArrowDownUp size={16} aria-hidden="true"/><select aria-label="Sort projects" disabled={disabled} value={sort} onChange={event=>onSort(event.target.value)}>{sorts.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></div>
    </div></div>
    <div id={panelId} className="cl-filter-reveal" data-open={open} inert={!open}><div className="cl-filter-inner">{open&&<fieldset className="cl-filter-panel pl-filter-panel" disabled={disabled} onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();dismiss();}}}>
      <legend className="cl-sr">Project filters</legend>
      <EnumFilter field="status" value={filters.status} values={["ACTIVE","INACTIVE"]} onChange={onFilter}/>
      <EnumFilter field="type" value={filters.type} values={["INBOUND","OUTBOUND"]} onChange={onFilter}/>
      <label>Location<input type="search" aria-label="Filter by location" maxLength={200} placeholder="City or location…" value={filters.location} onChange={event=>onFilter("location",event.target.value)}/></label>
      <label>Project date from<input type="date" min="1000-01-01" max="9999-12-31" aria-label="Project date from" aria-invalid={Boolean(dateError)} aria-describedby={dateError?dateErrorId:undefined} value={filters.dateFrom} onChange={event=>onFilter("dateFrom",event.target.value)}/></label>
      <label>Project date to<input type="date" min="1000-01-01" max="9999-12-31" aria-label="Project date to" aria-invalid={Boolean(dateError)} aria-describedby={dateError?dateErrorId:undefined} value={filters.dateTo} onChange={event=>onFilter("dateTo",event.target.value)}/></label>
      {dateError&&<p id={dateErrorId} className="pl-date-error">{dateError}</p>}
    </fieldset>}</div></div>
    {active.length>0&&<div className="cl-active-filters" aria-label="Active filters">
      {active.map(([key,value])=><span key={key} className="cl-filter-chip-wrap"><button type="button" className="cl-filter-chip" disabled={disabled} aria-label={"Remove "+fields[key]+" filter"} onClick={()=>{onFilter(key,"");trigger.current?.focus();}}>{fields[key]}: {label(key,value)}<X size={14} aria-hidden="true"/></button></span>)}
      <button type="button" className="cl-filter-retry" disabled={disabled} onClick={()=>{onReset();trigger.current?.focus();}}>Clear filters</button>
    </div>}
  </div>;
}

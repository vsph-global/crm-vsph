import {useEffect,useId,useRef,useState} from "react";
import {Download,ChevronDown,FileSpreadsheet,FileText} from "lucide-react";
import toast from "react-hot-toast";
import {exportCsv} from "../../utils/csv.js";
import {safeSpreadsheetValue} from "./contactListUtils.js";
import {exportContactExcel,exportAccountExcel,exportOpportunityExcel,exportProjectExcel,exportCampaignExcel,exportEmailHistoryExcel} from "./contactExcel.js";

export default function ContactExport({rows,selectedCount,page,columns,disabled,resource="contacts",buttonLabel}){
  const [open,setOpen]=useState(false);
  const menuId=useId();
  const root=useRef(null),trigger=useRef(null),first=useRef(null);
  const expanded=open&&!disabled;
  useEffect(()=>{
    if(!expanded)return;
    first.current?.focus();
    const outside=event=>{if(!root.current?.contains(event.target))setOpen(false);};
    document.addEventListener("pointerdown",outside);
    return()=>document.removeEventListener("pointerdown",outside);
  },[expanded]);
  const close=()=>{setOpen(false);trigger.current?.focus();};
  const download=format=>{
    close();
    if(disabled||!rows.length)return;
    const basename=selectedCount?resource+"-selected":resource+"-page-"+page;
    try{
      if(format==="xlsx")(resource==="email-history"?exportEmailHistoryExcel:resource==="campaigns"?exportCampaignExcel:resource==="projects"?exportProjectExcel:resource==="opportunities"?exportOpportunityExcel:resource==="accounts"?exportAccountExcel:exportContactExcel)(basename+".xlsx",rows,columns,{selected:selectedCount>0,page});
      else exportCsv(basename+".csv",rows,columns.map(column=>({...column,value:record=>safeSpreadsheetValue(column.value(record))})));
    }catch{toast.error("Could not export "+resource+". Please try again.");}
  };
  const label=buttonLabel||(selectedCount?"Export selected":"Export page");
  return <div ref={root} className="cl-export" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false);}} onKeyDown={event=>{if(expanded&&event.key==="Escape"){event.preventDefault();close();}}}>
    <button ref={trigger} type="button" className="cl-button" disabled={disabled} aria-expanded={expanded} aria-controls={expanded?menuId:undefined} title={selectedCount?"Export selected "+resource+" from this page":"Export the current page only"} onClick={()=>setOpen(v=>!v)}><Download size={17} aria-hidden="true"/>{label}<ChevronDown size={14} aria-hidden="true" className="cl-export-chevron" data-open={expanded}/></button>
    {expanded&&<div className="cl-export-menu" id={menuId} role="group" aria-label="Export format">
      <button ref={first} type="button" onClick={()=>download("xlsx")}><FileSpreadsheet size={17} aria-hidden="true"/> Excel (.xlsx)</button>
      <button type="button" onClick={()=>download("csv")}><FileText size={17} aria-hidden="true"/> CSV (.csv)</button>
    </div>}
  </div>;
}

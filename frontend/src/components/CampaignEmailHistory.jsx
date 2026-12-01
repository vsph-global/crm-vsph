import {useEffect,useId,useLayoutEffect,useRef,useState} from "react";
import {AlertCircle,ChevronLeft,ChevronRight,Filter,Mail,RefreshCw,Search,X} from "lucide-react";
import {api} from "../utils/api";
import {pageRange} from "./contact/contactListUtils.js";
import ContactExport from "./contact/ContactExport.jsx";
import {EMAIL_HISTORY_LIMIT,EMAIL_HISTORY_STATUSES,EMPTY_EMAIL_FILTERS,emailHistoryColumns,emailHistoryCount,emailHistoryDate,emailHistoryQuery,emailHistoryStatus,validateEmailHistoryPage} from "./campaign/emailHistoryUtils.mjs";

function Status({value}){
  return <span className="cm-email-status" data-status={value}><i aria-hidden="true"/>{emailHistoryStatus(value)}</span>;
}
function HistoryCell({label,children}){
  return <td role="cell" className="cl-data-cell"><span className="cl-mobile-label" aria-hidden="true">{label}</span>{children}</td>;
}
function EmailDetail({id,onClose}){
  const dialog=useRef(null),titleId=useId();
  const [revision,setRevision]=useState(0),[result,setResult]=useState(null);
  const key=JSON.stringify([id,revision]),current=result?.key===key?result:null,detail=current?.data;
  useLayoutEffect(()=>{
    const node=dialog.current;node.showModal();
    return()=>{if(node.open)node.close();};
  },[]);
  useEffect(()=>{
    let active=true;
    api.get("/api/campaigns/emails/"+encodeURIComponent(id)).then(response=>{
      if(!response?.success||response.data?.campaign_email_id!==id||!Array.isArray(response.data.recipients))throw Error("Invalid email detail");
      if(active)setResult({key,data:response.data});
    }).catch(()=>{if(active)setResult({key,error:true});});
    return()=>{active=false;};
  },[id,key]);
  return <dialog ref={dialog} className="cm-email-dialog" aria-labelledby={titleId} onCancel={event=>{event.preventDefault();onClose();}}>
    <header className="cm-email-dialog-header"><h2 id={titleId}>Email details</h2><button type="button" className="cl-icon" aria-label="Close email details" onClick={onClose}><X size={20} aria-hidden="true"/></button></header>
    <div className="cm-email-dialog-body">
      {!current?<div role="status" className="cl-state">Loading email details…</div>:current.error?<div role="alert" className="cl-state"><strong>Unable to load email details</strong><button type="button" className="cl-button" onClick={()=>setRevision(v=>v+1)}>Retry details</button></div>:detail&&<>
        <h3 className="cm-email-subject">{detail.subject||"No subject"}</h3>
        <dl className="cm-email-meta"><div><dt>Sender</dt><dd>{detail.sender?.user_name||detail.sender_email||"Unavailable"}</dd></div><div><dt>Sender email</dt><dd>{detail.sender_email||"Unavailable"}</dd></div><div><dt>Template</dt><dd>{detail.template_name||"Not set"}</dd></div><div><dt>Created</dt><dd>{emailHistoryDate(detail.created_at)}</dd></div><div><dt>Completed</dt><dd>{emailHistoryDate(detail.sent_at)}</dd></div><div><dt>Status</dt><dd><Status value={detail.status}/></dd></div></dl>
        <div className="cm-email-counts">{[["Recipients","recipient_count"],["Sent","sent_count"],["Failed","failed_count"]].map(([label,field])=><div key={field}><span>{label}</span><strong>{emailHistoryCount(detail[field])}</strong></div>)}</div>
        {detail.error&&<p className="cm-email-error" role="status">{detail.error}</p>}
        <h3 className="cm-email-section-title">Recipient results</h3>
        {detail.recipients.length?<ul className="cm-email-recipients">{detail.recipients.map(recipient=><li key={recipient.recipient_id}><div><strong>{recipient.name||recipient.email}</strong><span>{recipient.email}</span>{recipient.error&&<span className="cm-email-error">{recipient.error}</span>}</div><Status value={recipient.status}/></li>)}</ul>:<p className="cl-muted">No recipient records available.</p>}
      </>}
    </div>
  </dialog>;
}
export default function CampaignEmailHistory(){
  const [search,setSearch]=useState(""),[filters,setFilters]=useState(EMPTY_EMAIL_FILTERS),[page,setPage]=useState(1),[revision,setRevision]=useState(0),[result,setResult]=useState(null),[detailId,setDetailId]=useState(null),[filtersOpen,setFiltersOpen]=useState(false);
  const filterId=useId(),filterTrigger=useRef(null),detailTrigger=useRef(null);
  const dateError=filters.dateFrom&&filters.dateTo&&filters.dateFrom>filters.dateTo?"Start date must be on or before end date.":"";
  const query=emailHistoryQuery(page,search,filters),key=JSON.stringify([query,revision]),current=result?.key===key?result:null;
  const loading=!current&&!dateError,error=dateError||current?.error,rows=error?[]:current?.data||[],total=error?0:current?.total||0;
  const range=pageRange(page,EMAIL_HISTORY_LIMIT,total),filtered=Boolean(search.trim()||Object.values(filters).some(v=>v.trim()));
  useEffect(()=>{
    if(dateError)return;
    let active=true;
    const timer=setTimeout(async()=>{
      try{
        const data=validateEmailHistoryPage(await api.get("/api/campaigns/emails?"+query));
        if(!active)return;
        const last=Math.max(1,Math.ceil(data.total/EMAIL_HISTORY_LIMIT));
        if(page>last){setPage(last);return;}
        setResult({key,...data});
      }catch{if(active)setResult({key,error:"Could not load email history. Please try again."});}
    },250);
    return()=>{active=false;clearTimeout(timer);};
  },[query,key,page,dateError]);
  const changeFilter=(field,value)=>{setFilters(previous=>({...previous,[field]:value}));setPage(1);};
  const reset=()=>{setSearch("");setFilters(EMPTY_EMAIL_FILTERS);setPage(1);};
  const closeDetail=()=>{setDetailId(null);detailTrigger.current?.focus();};
  return <section className="cm-email-history" aria-label="Email history">
    <div className="cl-toolbar">
      <div className="cl-search"><Search size={18} aria-hidden="true"/><input type="search" aria-label="Search email subjects" placeholder="Search email subjects…" maxLength={200} value={search} onChange={event=>{setSearch(event.target.value);setPage(1);}}/>{search&&<button type="button" className="cl-icon" aria-label="Clear email search" onClick={()=>{setSearch("");setPage(1);}}><X size={16} aria-hidden="true"/></button>}</div>
      <div className="cl-discovery-actions">
        <button ref={filterTrigger} type="button" className="cl-button" aria-expanded={filtersOpen} aria-controls={filterId} onClick={()=>setFiltersOpen(v=>!v)}><Filter size={16} aria-hidden="true"/> Filters{Object.values(filters).filter(v=>v.trim()).length>0&&<span className="cl-filter-count">{Object.values(filters).filter(v=>v.trim()).length}</span>}</button>
        <button type="button" className="cl-button" disabled={loading||Boolean(dateError)} onClick={()=>setRevision(v=>v+1)}><RefreshCw size={16} aria-hidden="true"/> Refresh history</button>
        <ContactExport resource="email-history" buttonLabel="Export history page" rows={rows} selectedCount={0} page={page} columns={emailHistoryColumns} disabled={loading||Boolean(error)||!rows.length}/>
      </div>
    </div>
    <div id={filterId} hidden={!filtersOpen}>
      {filtersOpen&&<fieldset className="cl-filter-panel cm-email-filter-panel" onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();setFiltersOpen(false);filterTrigger.current?.focus();}}}>
        <legend className="cl-sr">Email history filters</legend>
        <label>Sender<input type="search" aria-label="Filter email sender" placeholder="Name or address" maxLength={200} value={filters.sender} onChange={event=>changeFilter("sender",event.target.value)}/></label>
        <label>Status<select aria-label="Filter email status" value={filters.status} onChange={event=>changeFilter("status",event.target.value)}><option value="">All statuses</option>{EMAIL_HISTORY_STATUSES.map(status=><option key={status} value={status}>{emailHistoryStatus(status)}</option>)}</select></label>
        <label>Created from (UTC)<input aria-label="Email created from" type="date" min="1000-01-01" max="9999-12-30" value={filters.dateFrom} aria-invalid={Boolean(dateError)} onChange={event=>changeFilter("dateFrom",event.target.value)}/></label>
        <label>Created to (UTC)<input aria-label="Email created to" type="date" min="1000-01-01" max="9999-12-30" value={filters.dateTo} aria-invalid={Boolean(dateError)} onChange={event=>changeFilter("dateTo",event.target.value)}/></label>
      </fieldset>}
    </div>
    {filtered&&<div className="cl-active-filters"><span className="cl-muted">Filtered history</span><button type="button" className="cl-filter-retry" onClick={reset}>Clear history filters</button></div>}
    <div className="cl-table-wrap" aria-busy={loading}>
      <table role="table" className="cl-table cm-email-table" aria-label="Email history records">
        <colgroup><col className="cm-email-subject-col"/><col/><col/><col className="cm-email-number-col"/><col className="cm-email-number-col"/><col className="cm-email-number-col"/><col className="cm-email-date-col"/><col className="cm-email-status-col"/></colgroup>
        <thead role="rowgroup"><tr role="row">{["Subject","Sender","Template","Recipients","Sent","Failed","Created (UTC)","Status"].map(label=><th key={label} scope="col" role="columnheader">{label}</th>)}</tr></thead>
        <tbody role="rowgroup">
          {loading?<tr role="row" className="cl-state-row"><td colSpan={8} role="cell"><div className="cl-skeleton" role="status" aria-label="Loading email history">{Array.from({length:5},(_,i)=><div key={i} className="cl-skeleton-line" aria-hidden="true"><i/><span/><span/><span/></div>)}</div></td></tr>:error?<tr role="row" className="cl-state-row"><td colSpan={8} role="cell"><div role="alert" className="cl-state"><AlertCircle size={25}/><strong>{dateError?"Invalid email date range":"Unable to load email history"}</strong><p>{error}</p><button className="cl-button" type="button" onClick={dateError?reset:()=>setRevision(v=>v+1)}>{dateError?"Reset history filters":"Retry history"}</button></div></td></tr>:!rows.length?<tr role="row" className="cl-state-row"><td role="cell" colSpan={8}><div className="cl-state"><Mail size={28}/><strong>{filtered?"No matching emails":"No email history yet"}</strong><p>{filtered?"Try different filters.":"Email sends will appear here."}</p>{filtered&&<button type="button" className="cl-button" onClick={reset}>Clear filters</button>}</div></td></tr>:rows.map(row=><tr key={row.campaign_email_id} role="row">
          <td role="cell" className="cl-identity-cell"><button type="button" className="cl-name cm-email-name" title={row.subject||"No subject"} onClick={event=>{detailTrigger.current=event.currentTarget;setDetailId(row.campaign_email_id);}}>{row.subject||"No subject"}</button></td>
          <HistoryCell label="Sender"><span className="cm-email-sender">{row.sender?.user_name||row.sender_email||"Unavailable"}{row.sender?.user_name&&<small>{row.sender_email}</small>}</span></HistoryCell>
          <HistoryCell label="Template">{row.template_name||"Not set"}</HistoryCell>
          {["recipient_count","sent_count","failed_count"].map((field,i)=><HistoryCell key={field} label={["Recipients","Sent","Failed"][i]}><span className="cm-metric">{emailHistoryCount(row[field])}</span></HistoryCell>)}
          <HistoryCell label="Created (UTC)">{emailHistoryDate(row.created_at)}</HistoryCell><HistoryCell label="Status"><Status value={row.status}/></HistoryCell>
        </tr>)}
        </tbody>
      </table>
    </div>
    <footer className="cl-footer"><span className="cl-muted" role="status">{loading?"Loading email history…":error?"Email history unavailable":"Showing "+range.first+"–"+range.last+" of "+total+" emails"}</span><div className="cl-pagination"><button type="button" className="cl-icon" aria-label="Previous email page" disabled={page===1||loading||Boolean(error)} onClick={()=>setPage(p=>p-1)}><ChevronLeft size={18} aria-hidden="true"/></button><span>Page {page} of {range.pages}</span><button type="button" className="cl-icon" aria-label="Next email page" disabled={page>=range.pages||loading||Boolean(error)} onClick={()=>setPage(p=>p+1)}><ChevronRight size={18} aria-hidden="true"/></button></div></footer>
    {detailId&&<EmailDetail key={detailId} id={detailId} onClose={closeDetail}/>}
  </section>;
}

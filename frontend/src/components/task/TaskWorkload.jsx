import {useEffect,useState} from "react";
import {AlertCircle,ChevronLeft,ChevronRight,Download,Search,Users} from "lucide-react";
import {api} from "../../utils/api.js";
import {exportCsv} from "../../utils/csv.js";
import {dayBounds,safeTaskCell} from "./taskWorkspace.mjs";
const columns=[["Member",u=>u.user_name],["Role",u=>u.user_role],["Active membership",u=>u.user_status?"Yes":"No"],["Open",u=>u.counts.active],["Todo",u=>u.counts.TODO],["In progress",u=>u.counts.IN_PROGRESS],["Blocked",u=>u.counts.BLOCKED],["Due today",u=>u.counts.dueToday],["Overdue",u=>u.counts.overdue],["Completed",u=>u.counts.COMPLETED]].map(([label,value])=>({label,value:u=>safeTaskCell(value(u))}));
const metrics=[["active","Open tasks"],["overdue","Overdue"],["blocked","Blocked"],["completedToday","Completed today"],["unassigned","Unassigned open"]];
const PAGE=10;
export default function TaskWorkload({revision,onDrill}){
  const [page,setPage]=useState(1),[search,setSearch]=useState(""),[attempt,setAttempt]=useState(0),[result,setResult]=useState(null);
  const key=JSON.stringify([page,search,attempt,revision]);
  const ready=result?.key===key,data=ready?result.data:null;
  useEffect(()=>{
    let active=true;
    const timer=setTimeout(async()=>{
      try{
        const query=new URLSearchParams({page:String(page),limit:String(PAGE),search,...dayBounds()});
        const res=await api.get("/api/tasks/workload?"+query);
        if(!res.success||!Array.isArray(res.data)||!res.summary||!res.pagination)throw Error(res.message||"Could not load workload.");
        if(active){
          if(page>Math.max(1,res.pagination.totalPages)){setPage(Math.max(1,res.pagination.totalPages));return;}
          setResult({key,data:res});
        }
      }catch(error){if(active)setResult({key,error:error.message||"Could not load workload."});}
    },200);
    return ()=>{active=false;clearTimeout(timer);};
  },[key,page,search]);
  return <div className="tw-workload">
    <div className="tw-workload-intro"><h2>Team workload</h2><p>Organization totals · member counts across all tasks</p></div>
    <div className="tw-workload-metrics" aria-label="Organization workload summary">{metrics.map(([id,label])=><div className="tw-metric" key={id} data-metric={id}><span>{label}</span><strong>{data?data.summary[id]:"—"}</strong>{id==="unassigned"&&data?.summary.unassigned>0&&<button className="tw-text-button" onClick={()=>onDrill("__unassigned__","","")}>View tasks</button>}</div>)}</div>
    <div className="tw-workload-toolbar">
      <label className="tw-search"><Search size={17}/><input type="search" aria-label="Search team members" placeholder="Search team members…" maxLength={200} value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/></label>
      <button className="tw-button" type="button" disabled={!data?.data.length} onClick={()=>exportCsv("team-workload-current-page.csv",data.data,columns)}><Download size={16}/> Export workload page</button>
    </div>
    <div className="tw-workload-table" aria-busy={!ready}>
      {!ready?<div className="tw-state" role="status">Loading workload…</div>:result.error?<div className="tw-state" role="alert"><AlertCircle size={22}/><strong>Couldn't load workload</strong><span>{result.error}</span><button className="tw-button" onClick={()=>setAttempt(n=>n+1)}>Retry workload</button></div>:!data?.data.length?<div className="tw-state"><Users size={26}/><strong>No matching team members</strong><span>Try another name.</span></div>:<table>
        <thead><tr>{["Team member","Open","Todo","In progress","Blocked","Due today","Overdue","Completed"].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{data.data.map(user=><tr key={user.user_id}>
          <th scope="row"><button className="tw-title" type="button" onClick={()=>onDrill(user.user_id,"","")}>{user.user_name||"Unnamed member"}</button><span className="tw-workload-role">{user.user_role==="ADMIN"?(user.user_is_tenant_owner?"Owner":"Admin"):user.user_role}{user.user_status===false?" · Inactive":""}</span></th>
          {["active","TODO","IN_PROGRESS","BLOCKED","dueToday","overdue","COMPLETED"].map(id=><td key={id} data-count={id}><button type="button" disabled={user.counts[id]===0||id==="active"||id==="dueToday"} className="tw-workload-count" aria-label={user.user_name+" "+id+": "+user.counts[id]} onClick={()=>onDrill(user.user_id,id==="overdue"?"":id,id==="overdue"?"overdue":"")}>{user.counts[id]}</button></td>)}
        </tr>)}</tbody>
      </table>}
    </div>
    <p className="tw-workload-note">Member rows include inactive members, not deleted members. Organization totals include unassigned and historical assignments. Due today can overlap overdue; completed is all-time.</p>
    {data&&<footer className="tw-footer"><span>Showing {data.pagination.totalRecords?(page-1)*PAGE+1:0}–{Math.min(page*PAGE,data.pagination.totalRecords)} of {data.pagination.totalRecords} members</span><div><button type="button" className="tw-button" disabled={page<=1} onClick={()=>setPage(n=>n-1)}><ChevronLeft size={16}/> Previous</button><button type="button" className="tw-button" disabled={page>=data.pagination.totalPages} onClick={()=>setPage(n=>n+1)}>Next <ChevronRight size={16}/></button></div></footer>}
  </div>;
}

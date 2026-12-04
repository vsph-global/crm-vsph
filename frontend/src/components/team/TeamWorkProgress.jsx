import {useCallback,useEffect,useRef,useState} from 'react';
import {Loader2,RefreshCw} from 'lucide-react';
import {api} from '../../utils/api';
import {organizationWork} from './workProgress.js';

function Rate({value}){
 return value===null?<span aria-label="Not applicable">—</span>:<span className="team-work-rate"><span className="team-work-track" aria-hidden="true"><span style={{width:value+'%'}}/></span><span>{value}%</span></span>;
}
function WorkSummary({work}){
 const metrics=[['Total tasks',work.total],['Completed',work.completed],['To do',work.byStatus.TODO],['In progress',work.byStatus.IN_PROGRESS],['Blocked',work.byStatus.BLOCKED],['Overdue',work.overdue]];
 return <>
  <dl className="team-metrics" aria-label="Task counts">
   {metrics.map(([label,value])=><div key={label} className="team-metric"><dt>{label}</dt><dd className={label==='Overdue'&&value>0?'team-overdue':''}>{value}</dd></div>)}
  </dl>
  <dl className="team-work-rates" aria-label="Organization progress">
   <div><dt>Completion rate</dt><dd>{work.completion===null?'—':work.completion+'%'}</dd><Rate value={work.completion}/><p>{work.completed} of {work.total} tasks completed</p></div>
   <div><dt>Average recorded progress</dt><dd>{work.total===0?'—':work.averageProgress+'%'}</dd><p>Mean of recorded task progress, not the proportion completed.</p></div>
  </dl>
  <p className="team-work-note">Overdue counts unfinished tasks past their due date; it overlaps with task statuses and is not an additional status.</p>
 </>;
}
export default function TeamWorkProgress(){
 const [state,setState]=useState({phase:'loading',work:null});
 const sequence=useRef(0),locked=useRef(false);
 const load=useCallback(async()=>{
  if(locked.current)return;
  locked.current=true;const id=++sequence.current;
  setState({phase:'loading',work:null});
  try{
   const response=await api.get('/api/dashboard/metrics');
   const work=response.success?organizationWork(response.data?.work):null;
   if(id!==sequence.current)return;
   setState(work?{phase:'ready',work}:{phase:'error',work:null});
  }catch{
   if(id===sequence.current)setState({phase:'error',work:null});
  }finally{if(id===sequence.current)locked.current=false;}
 },[]);
 // Invalidate the current request and release the lock when this view unmounts.
 // This intentionally uses the latest request sequence, including a manual refresh.
 const invalidate=useCallback(()=>{
  sequence.current++;
  locked.current=false;
 },[]);
 useEffect(()=>{
  // eslint-disable-next-line react-hooks/set-state-in-effect
  load();
  return invalidate;
 },[load,invalidate]);
 const work=state.work;
 return <section className="team-progress" aria-label="Work progress">
  <div className="team-section-heading team-work-heading">
   <div><h2 className="text-sidebar text-lg font-semibold">Organization work</h2><p>Task status and recorded progress across the organization.</p></div>
   <button type="button" className="team-work-refresh" disabled={state.phase==='loading'} onClick={load}><RefreshCw size={15} aria-hidden="true"/> Refresh</button>
  </div>
  {state.phase==='loading'&&<p role="status" className="team-message flex items-center gap-2"><Loader2 size={18} className="animate-spin" aria-hidden="true"/>Loading work metrics...</p>}
  {state.phase==='error'&&<div className="team-message"><p role="alert">Could not load organization work metrics.</p><button type="button" className="team-link mt-2" onClick={load}>Retry work metrics</button></div>}
  {work&&<>
   <WorkSummary work={work}/>
   <div className="team-section">
    <div className="team-section-heading"><h2 className="text-sidebar text-lg font-semibold">Work by assignee</h2><span className="text-xs text-secondary">{work.byUser.length} workload groups</span></div>
    {work.total===0?<p role="status" className="team-message">No tasks yet. Work progress will appear when tasks are created.</p>:
    <>
    <p className="team-work-scroll-hint" id="team-work-scroll-hint">Scroll horizontally to see all columns.</p>
    <div className="team-table-scroll team-work-scroll" tabIndex={0} role="region" aria-describedby="team-work-scroll-hint" aria-label="Work progress table, scroll horizontally if needed">
     <table className="team-table team-work-table" aria-label="Work progress by person">
      <thead><tr className="team-table-head"><th scope="col">Assignee</th><th scope="col">Tasks</th><th scope="col">Completed</th><th scope="col">Overdue</th><th scope="col">Completion rate</th><th scope="col">Avg. recorded progress</th></tr></thead>
      <tbody>{work.byUser.map(row=><tr key={row.user_id??'unassigned'}>
       <th scope="row" className="team-work-person">{row.user_id===null||row.user_id===undefined?'Unassigned':row.user_name||'Unknown assignee'}</th>
       <td>{row.total}</td><td>{row.completed}</td><td className={row.overdue>0?'team-overdue':''}>{row.overdue}</td><td><Rate value={row.completion}/></td><td className="team-work-numeric">{row.total===0?'—':row.averageProgress+'%'}</td>
      </tr>)}</tbody>
     </table>
    </div></>}
    <p className="team-work-note">Only assignees with tasks are included. Unassigned tasks remain part of organization totals.</p>
   </div>
  </>}
 </section>;
}

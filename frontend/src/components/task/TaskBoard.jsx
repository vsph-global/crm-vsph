import { useEffect, useState } from "react";
import { AlertCircle, ChevronLeft, ChevronRight, Flag, GripVertical, Loader2 } from "lucide-react";
import { api } from "../../utils/api.js";
import { TASK_STATUSES, taskLabel, taskMoves, laneQuery, dueLabel } from "./taskWorkspace.mjs";

const LANE_SIZE = 5;
function Lane({status, filters, scope, assigned, revision, role, actor, editGrant, busy, drag, setDrag, onMove, onOpen}) {
  const [page,setPage]=useState(1),[attempt,setAttempt]=useState(0),[result,setResult]=useState(null);
  const excluded=Boolean(filters.status&&filters.status!==status);
  const key=JSON.stringify([scope,assigned,filters,status,page,revision,attempt]);
  const ready=result?.key===key;
  const data=ready?result.data:null;
  const error=ready?result.error:"";
  const allowed=Boolean(drag&&taskMoves(role,actor,drag,editGrant).includes(status)&&!busy&&!excluded);
  const [over,setOver]=useState(false);
  useEffect(()=>{
    if(excluded)return;
    let active=true;
    const timer=setTimeout(async()=>{
      try{
        const res=await api.get("/api/tasks?"+laneQuery(filters,scope,assigned,status,page,LANE_SIZE));
        if(!res.success||!Array.isArray(res.data)||!res.pagination)throw Error(res.message||"Unable to load lane.");
        if(active){
          if(page>Math.max(1,res.pagination.totalPages)){setPage(Math.max(1,res.pagination.totalPages));return;}
          setResult({key,data:res,error:""});
        }
      }catch(err){if(active)setResult({key,data:null,error:err.message||"Unable to load lane."});}
    },150);
    return ()=>{active=false;clearTimeout(timer);};
  },[key,excluded,filters,scope,assigned,status,page]);
  const rows=data?.data||[];
  const total=excluded?0:data?.pagination.totalRecords;
  return <section className="tw-lane" aria-label={taskLabel(status)+" lane"} data-status={status} data-drop={allowed?(over?"over":"allowed"):undefined}
    onDragOver={event=>{if(allowed){event.preventDefault();event.dataTransfer.dropEffect="move";setOver(true);}}}
    onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOver(false);}}
    onDrop={event=>{event.preventDefault();setOver(false);if(allowed&&event.dataTransfer.getData("text/plain")===drag.task_id)onMove(drag,status);setDrag(null);}}>
    <header className="tw-lane-head"><h2><span className="tw-status" data-status={status}><span className="tw-dot"/>{taskLabel(status)}</span></h2><span className="tw-lane-count" aria-label={total===undefined?"Count loading":total+" tasks"}>{total??"—"}</span></header>
    <div className="tw-lane-body" aria-busy={!excluded&&!ready}>
      {excluded?<p className="tw-lane-empty">Filtered out</p>:!ready?<div className="tw-lane-empty" role="status"><Loader2 size={16} className="tw-spin"/> Loading</div>:error?<div className="tw-lane-empty" role="alert"><AlertCircle size={16}/><span>{error}</span><button type="button" className="tw-button" onClick={()=>setAttempt(n=>n+1)}>Retry lane</button></div>:!rows.length?<p className="tw-lane-empty">No tasks</p>:rows.map(task=>{
        const moves=taskMoves(role,actor,task,editGrant);
        const title=task.task_subject||"Untitled task";
        const movable=moves.length>0&&!busy;
        return <article key={task.task_id} className="tw-board-card" data-task-id={task.task_id} data-dragging={drag?.task_id===task.task_id||undefined} draggable={movable}
          onDragStart={event=>{if(!movable){event.preventDefault();return;}event.dataTransfer.setData("text/plain",task.task_id);event.dataTransfer.effectAllowed="move";setDrag(task);}}
          onDragEnd={()=>{setDrag(null);setOver(false);}}>
          <div className="tw-board-card-top"><span className="tw-priority" data-priority={task.task_priority}><Flag size={12}/>{taskLabel(task.task_priority)}</span>{moves.length>0&&<GripVertical size={16} className="tw-grip" aria-hidden="true"/>}</div>
          <button type="button" className="tw-title" disabled={busy} onClick={()=>onOpen(task.task_id)}>{title}</button>
          {task.task_description&&<p className="tw-card-description">{task.task_description}</p>}
          <div className="tw-board-progress"><progress aria-label={"Progress for "+title} max="100" value={status==="COMPLETED"?100:task.task_progress||0}/><span>{task.task_target!=null?(task.task_quantity??0)+"/"+task.task_target+" "+task.task_unit:status==="COMPLETED"?"Done":(task.task_progress||0)+"%"}</span></div>
          <div className="tw-card-meta"><span>{task.user?.user_name||"Unassigned"}</span><span>{dueLabel(task.task_due_date)}</span></div>
          {moves.length>0&&<select className="tw-move" aria-label={"Move "+title} value="" disabled={busy} onChange={event=>{if(event.target.value)onMove(task,event.target.value);}}><option value="">Move to…</option>{moves.map(next=><option key={next} value={next}>{taskLabel(next)}</option>)}</select>}
        </article>;
      })}
    </div>
    {data&&total>LANE_SIZE&&<footer className="tw-lane-footer"><button type="button" className="tw-icon" aria-label={"Previous "+taskLabel(status)+" page"} disabled={busy||page<=1} onClick={()=>setPage(n=>n-1)}><ChevronLeft size={16}/></button><span>{(page-1)*LANE_SIZE+1}–{Math.min(page*LANE_SIZE,total)} of {total}</span><button type="button" className="tw-icon" aria-label={"Next "+taskLabel(status)+" page"} disabled={busy||page>=data.pagination.totalPages} onClick={()=>setPage(n=>n+1)}><ChevronRight size={16}/></button></footer>}
  </section>;
}
export default function TaskBoard(props) {
  const [drag,setDrag]=useState(null);
  return <div className="tw-board" aria-label="Task board">{TASK_STATUSES.map(status=><Lane key={status} {...props} status={status} drag={drag} setDrag={setDrag}/>)}</div>;
}

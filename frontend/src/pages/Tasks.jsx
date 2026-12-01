import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, Check, ChevronLeft, ChevronRight, Download, Edit2, Flag, Kanban, ListChecks, Plus, Search, Trash2, Users } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "../utils/api.js";
import { exportCsv } from "../utils/csv.js";
import { canDoAction, currentOrgRole } from "../utils/modules.js";
import { readSessionValue } from "../utils/session.js";
import AddTaskModal from "../components/modals/AddTaskModal.jsx";
import TaskBoard from "../components/task/TaskBoard.jsx";
import TaskTemplates from "../components/task/TaskTemplates.jsx";
import TaskWorkload from "../components/task/TaskWorkload.jsx";
import {bulkAssigneeEligible,bulkOperation,runTaskBulk} from "../components/task/taskBulk.mjs";
import TaskInspector from "../components/task/TaskInspector.jsx";
import { TASK_GROUPS, dayBounds, taskGroup, taskLabel, dueLabel, taskEditable, canComplete, safeTaskCell, taskMoves, taskMovePayload } from "../components/task/taskWorkspace.mjs";
import "./tasksWorkspace.css";

const LIMIT = 20;
const metrics = [["active","Open"],["dueToday","Due today"],["overdue","Overdue"],["completedToday","Completed today"]];
const emptyFilters = { search: "", status: "", priority: "", deadline: "", sort: "due_asc" };
const exportColumns = [
  ["Subject", t=>t.task_subject], ["Status",t=>taskLabel(t.task_status)], ["Priority",t=>taskLabel(t.task_priority)],
  ["Progress",t=>t.task_progress], ["Due date",t=>t.task_due_date], ["Assigned to",t=>t.user?.user_name],
].map(([label, value])=>({ label, value: row=>safeTaskCell(value(row)) }));

function Filter({label, value, onChange, options}) {
  return <label className="tw-filter"><span>{label}</span><select aria-label={label} value={value} onChange={e=>onChange(e.target.value)}>
    {options.map(([key,text])=><option key={key} value={key}>{text}</option>)}
  </select></label>;
}
function TaskRow({task, role, actor, editGrant, deleteGrant, selectGrant, checked, busy, onSelect, onComplete, onView, onEdit, onDelete}) {
  const editable=editGrant&&taskEditable(role,actor,task);
  const completed=task.task_status==="COMPLETED";
  const complete=editGrant&&canComplete(role,actor,task);
  return <div className="tw-task" data-selected={checked||undefined}>
    <div className="tw-task-main">
      {selectGrant&&<label className="tw-select"><input type="checkbox" checked={checked} disabled={busy||!taskEditable(role,actor,task)} aria-label={"Select "+(task.task_subject||"task")} onChange={onSelect}/></label>}
      <button type="button" className="tw-complete" data-complete={completed} disabled={!complete||busy} aria-label={completed?"Completed: "+task.task_subject:"Complete "+task.task_subject} title={completed?"Completed":complete?"Mark complete":"Completion not available for this task"} onClick={onComplete}><span>{completed&&<Check size={14}/>}</span></button>
      <div className="tw-task-name"><button type="button" className="tw-title" onClick={onView}>{task.task_subject||"Untitled task"}</button>
        {task.task_description&&<span className="tw-description">{task.task_description}</span>}</div>
    </div>
    <div className="tw-cell"><span className="tw-mobile-label">Status</span><span className="tw-status" data-status={task.task_status}><span className="tw-dot"/>{taskLabel(task.task_status)}</span></div>
    <div className="tw-cell"><span className="tw-mobile-label">Priority</span><span className="tw-priority" data-priority={task.task_priority}><Flag size={13}/>{taskLabel(task.task_priority)}</span></div>
    <div className="tw-cell tw-progress"><span className="tw-mobile-label">Progress</span>{completed?<span>Done</span>:<><progress aria-label={"Progress for "+(task.task_subject||"task")} max="100" value={Number(task.task_progress)||0}/><span>{task.task_target!=null?(task.task_quantity??0)+"/"+task.task_target+" "+task.task_unit:(Number(task.task_progress)||0)+"%"}</span></>}</div>
    <div className="tw-cell tw-due"><span className="tw-mobile-label">Due</span>{dueLabel(task.task_due_date)}</div>
    <div className="tw-cell tw-assignee"><span className="tw-mobile-label">Assigned to</span><span className="tw-avatar" aria-hidden="true">{task.user?.user_name?.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase()||"—"}</span><span>{task.user?.user_name||"Unassigned"}</span></div>
    <div className="tw-actions">
      {editable&&role!=="EMPLOYEE"&&<button className="tw-icon" type="button" aria-label={"Edit "+task.task_subject} disabled={busy} onClick={onEdit}><Edit2 size={16}/></button>}
      {deleteGrant&&taskEditable(role,actor,task)&&<button className="tw-icon tw-danger" type="button" aria-label={"Delete "+task.task_subject} disabled={busy} onClick={onDelete}><Trash2 size={16}/></button>}
    </div>
  </div>;
}

export default function Tasks() {
  const role=currentOrgRole(), actor=readSessionValue("vsph_user_id");
  const employee=role==="EMPLOYEE",manager=["ORG_ADMIN","ORG_SUPER_ADMIN"].includes(role);
  const canCreate=canDoAction("TASKS","CREATE"), canEdit=canDoAction("TASKS","EDIT"), canDelete=!employee&&canDoAction("TASKS","DELETE");
  const [params,setParams]=useSearchParams();
  const assigned=employee?"":params.get("assigned_to")||"";
  const scope=employee?"mine":params.get("scope")==="mine"?"mine":"all";
  const taskId=params.get("task_id");
  const view=params.get("view")==="workload"&&manager?"workload":params.get("view")==="board"?"board":"list";
  const [filters,setFilters]=useState(emptyFilters);
  const [templatesOpen,setTemplatesOpen]=useState(false);
  const [bulkAction,setBulkAction]=useState("assign"),[bulkValue,setBulkValue]=useState(""),[bulkReport,setBulkReport]=useState(null);
  const [page,setPage]=useState(1),[revision,setRevision]=useState(0);
  const [result,setResult]=useState(null),[selection,setSelection]=useState({key:"",ids:[]});
  const [collapsed,setCollapsed]=useState({}),[composer,setComposer]=useState(null),[busy,setBusy]=useState(false);
  const lock=useRef(false),listHeading=useRef(null);
  const [assignees,setAssignees]=useState(null),[assigneeError,setAssigneeError]=useState(false),[assigneeAttempt,setAssigneeAttempt]=useState(0);
  const selectionKey=JSON.stringify([scope,assigned,filters,page]);
  const key=JSON.stringify([selectionKey,revision]);
  const ready=result?.key===key;
  const data=ready?result.data:null;
  const error=ready?result.error:"";
  const rows=data?.data||[];
  const selectGrant=!employee&&(canEdit||canDelete);
  const eligibleRows=rows.filter(t=>taskEditable(role,actor,t));
  const selected=selection.key===selectionKey?selection.ids.filter(id=>eligibleRows.some(t=>t.task_id===id)):[];
  useEffect(()=>{
    if(employee)return;
    let active=true;
    api.get("/api/users?limit=100").then(res=>{
      if(!res.success||!Array.isArray(res.data))throw new Error("Assignees unavailable");
      if(active){setAssignees(res.data);setAssigneeError(false);}
    }).catch(()=>{if(active){setAssignees([]);setAssigneeError(true);}});
    return ()=>{active=false;};
  },[employee,assigneeAttempt]);
  useEffect(()=>{
    if(view==="workload")return;
    let active=true;
    const timer=setTimeout(async()=>{
      try{
        const query=new URLSearchParams({workspace:"1",scope,page:String(page),limit:String(LIMIT),...dayBounds(),...filters});
        if(assigned&&scope==="all")query.set("assigned_to",assigned);
        const res=await api.get("/api/tasks?"+query);
        if(!res.success||!Array.isArray(res.data)||!res.pagination||!res.summary)throw Error(res.message||"Invalid task response");
        if(active){
          if(page>1&&page>Math.max(1,res.pagination.totalPages)){setPage(Math.max(1,res.pagination.totalPages));return;}
          setResult({key,data:res,error:""});
        }
      }catch(err){if(active)setResult({key,data:null,error:err.message||"Could not load tasks."});}
    },250);
    return ()=>{active=false;clearTimeout(timer);};
  },[key,scope,assigned,filters,page,view]);
  const refresh=()=>setRevision(n=>n+1);
  const change=(name,value)=>{setFilters(old=>({...old,[name]:value}));setPage(1);};
  const changeParams=(update)=>{const next=new URLSearchParams(params);update(next);setParams(next);};
  const changeScope=value=>{setPage(1);changeParams(next=>{next.set("scope",value);next.delete("assigned_to");});};
  const changeAssignee=value=>{setPage(1);changeParams(next=>{if(value)next.set("assigned_to",value);else next.delete("assigned_to");next.set("scope","all");});};
  const changeView=value=>{setSelection({key:"",ids:[]});changeParams(next=>{if(value==="board"||value==="workload")next.set("view",value);else next.delete("view");});};
  const drill=(id,status,deadline)=>{setFilters({...emptyFilters,status,deadline});setPage(1);setSelection({key:"",ids:[]});changeParams(next=>{next.delete("view");next.delete("task_id");next.set("scope","all");next.set("assigned_to",id);});};
  const open=id=>changeParams(next=>next.set("task_id",id));
  const close=()=>changeParams(next=>next.delete("task_id"));
  const select=id=>setSelection({key:selectionKey,ids:selected.includes(id)?selected.filter(x=>x!==id):[...selected,id]});
  const reset=()=>{setFilters(emptyFilters);setPage(1);changeParams(next=>next.delete("assigned_to"));};
  async function moveTask(task,status){
    if(lock.current||!taskMoves(role,actor,task,canEdit).includes(status))return;
    lock.current=true;setBusy(true);
    try{
      const res=await api.patch("/api/tasks/"+encodeURIComponent(task.task_id),taskMovePayload(status,task));
      if(!res.success)throw Error(res.message||"Could not move task");
      toast.success(status==="COMPLETED"?"Task completed":"Moved to "+taskLabel(status));
      listHeading.current?.focus();refresh();
    }catch(err){toast.error(err.message||"Could not move task");}
    finally{lock.current=false;setBusy(false);}
  }
  const completeTask=task=>moveTask(task,"COMPLETED");
  async function applyBulk(action,value,ids=selected){
    if(lock.current||!ids.length||!(action==="delete"?canDelete:manager&&canEdit))return;
    if(action==="assign"&&!(assignees||[]).some(u=>u.user_id===value&&bulkAssigneeEligible(role,u)))return;
    if(action!=="delete"&&!value)return;
    const tasks=rows.filter(t=>ids.includes(t.task_id));
    if(!tasks.length||!window.confirm((action==="delete"?"Delete":action==="assign"?"Reassign":action==="priority"?"Change priority for":"Move")+" "+tasks.length+" selected task"+(tasks.length===1?"":"s")+"?"))return;
    lock.current=true;setBusy(true);setBulkReport(null);
    try{
      const report=await runTaskBulk(tasks,t=>bulkOperation(t,role,actor,action,value),(id,payload)=>action==="delete"?api.delete("/api/tasks/"+encodeURIComponent(id),payload):api.patch("/api/tasks/"+encodeURIComponent(id),payload));
      setBulkReport({...report,action});
      setSelection({key:selectionKey,ids:report.failed.map(f=>f.id)});
      if(report.succeeded.length)toast.success(report.succeeded.length+" task(s) updated");
      if(report.failed.length)toast.error(report.failed.length+" task(s) failed");
      refresh();
    }catch(error){toast.error(error.message||"Bulk operation failed.");}
    finally{lock.current=false;setBusy(false);}
  }
  const remove=ids=>applyBulk("delete","",ids);
  const groups=TASK_GROUPS.map(([id,label])=>({id,label,rows:rows.filter(t=>taskGroup(t,data?.asOf,data?.dayEnd)===id)}));
  const total=data?.pagination.totalRecords??0;
  const allSelected=eligibleRows.length>0&&selected.length===eligibleRows.length;
  return <section className="tw-page" aria-label="Tasks workspace">
    <header className="tw-header">
      <div><h1>Tasks</h1><p>Plan work, follow up and stay on track.</p></div>
      <div className="tw-header-actions">
        <button className="tw-button" type="button" onClick={()=>setTemplatesOpen(true)}>Templates</button>
        {view==="list"&&<button type="button" className="tw-button" disabled={!rows.length||busy} onClick={()=>exportCsv("tasks-current-page.csv",rows,exportColumns)}><Download size={16}/> Export page</button>}
        <button type="button" className="tw-button tw-primary" disabled={!canCreate} title={!canCreate?"You do not have task creation access":undefined} onClick={()=>setComposer({})}><Plus size={18}/> New task</button>
      </div>
    </header>
    {view!=="workload"&&<>
    <nav className="tw-tabs" aria-label="Task scope">
      {!employee&&<button type="button" aria-pressed={scope==="all"} onClick={()=>changeScope("all")}>All tasks</button>}
      <button type="button" aria-pressed={scope==="mine"} onClick={()=>changeScope("mine")}>My tasks</button>
    </nav>
    <div className="tw-metrics" aria-label="Task summary">
      {metrics.map(([id,label])=><div key={id} className="tw-metric" data-metric={id}><span>{label}</span><strong>{data?data.summary[id]:"—"}</strong></div>)}
    </div>
    <div className="tw-tools">
      <label className="tw-search"><Search size={17}/><input type="search" aria-label="Search tasks" placeholder="Search tasks…" maxLength={200} value={filters.search} onChange={e=>change("search",e.target.value)}/></label>
      <Filter label="Deadline" value={filters.deadline} onChange={v=>change("deadline",v)} options={[["","All deadlines"],...TASK_GROUPS]}/>
      <Filter label="Status" value={filters.status} onChange={v=>change("status",v)} options={[["","All statuses"],...["TODO","IN_PROGRESS","BLOCKED","COMPLETED"].map(v=>[v,taskLabel(v)])]}/>
      <Filter label="Priority" value={filters.priority} onChange={v=>change("priority",v)} options={[["","All priorities"],...["HIGH","NORMAL","LOW"].map(v=>[v,taskLabel(v)])]}/>
      {!employee&&scope==="all"&&<Filter label="Assignee" value={assigned} onChange={changeAssignee} options={[["","Everyone"],["__unassigned__","Unassigned"],...(assigned&&assigned!=="__unassigned__"&&!assignees?.some(u=>u.user_id===assigned)?[[assigned,"Selected assignee"]]:[]),...(assignees||[]).map(u=>[u.user_id,u.user_name||"Unnamed user"])]}/>}
      {assigneeError&&!employee&&scope==="all"&&<button type="button" className="tw-text-button" onClick={()=>setAssigneeAttempt(n=>n+1)}>Retry assignees</button>}
      <Filter label="Sort" value={filters.sort} onChange={v=>change("sort",v)} options={[["due_asc","Due soonest"],["due_desc","Due latest"],["created_desc","Newest"],["created_asc","Oldest"],["subject_asc","Subject A–Z"]]}/>
      <button type="button" className="tw-text-button" onClick={reset}>Reset filters</button>
    </div>
    </>}
    <div className="tw-listbar">
      <span ref={listHeading} tabIndex={-1}><span className="tw-view-switch" role="group" aria-label="Task view"><button type="button" aria-pressed={view==="list"} onClick={()=>changeView("list")}><ListChecks size={15}/> List</button><button type="button" aria-pressed={view==="board"} onClick={()=>changeView("board")}><Kanban size={15}/> Board</button>{manager&&<button type="button" aria-pressed={view==="workload"} onClick={()=>changeView("workload")}><Users size={15}/> Workload</button>}</span><span className="tw-muted">{view!=="workload"&&data?total+" tasks":""}</span></span>
      {view==="list"&&selectGrant&&eligibleRows.length>0&&<div className="tw-bulk"><label><input type="checkbox" checked={allSelected} disabled={busy} onChange={()=>setSelection({key:selectionKey,ids:allSelected?[]:eligibleRows.map(t=>t.task_id)})}/> Select page</label>{selected.length>0&&canDelete&&<button type="button" className="tw-button tw-danger" disabled={busy} onClick={()=>remove(selected)}><Trash2 size={15}/> Delete {selected.length}</button>}</div>}
    </div>
    {view==="list"&&manager&&canEdit&&selected.length>0&&<div className="tw-bulk-tools" aria-label="Bulk task actions"><strong>{selected.length} selected</strong><Filter label="Bulk action" value={bulkAction} onChange={v=>{setBulkAction(v);setBulkValue("");}} options={[["assign","Reassign"],["priority","Change priority"],["status","Change status"]]}/><Filter label={bulkAction==="assign"?"New assignee":bulkAction==="priority"?"New priority":"New status"} value={bulkValue} onChange={setBulkValue} options={[["","Choose…"],...(bulkAction==="assign"?(assignees||[]).filter(u=>bulkAssigneeEligible(role,u)).map(u=>[u.user_id,u.user_name||"Unnamed user"]):bulkAction==="priority"?["HIGH","NORMAL","LOW"].map(s=>[s,taskLabel(s)]):["TODO","IN_PROGRESS","BLOCKED","COMPLETED"].map(s=>[s,taskLabel(s)]))]}/><button type="button" className="tw-button tw-primary" disabled={busy||!bulkValue} onClick={()=>applyBulk(bulkAction,bulkValue)}>{busy?"Applying…":"Apply to selected"}</button></div>}
    {bulkReport&&<div className="tw-bulk-report" role="status"><div><strong>{bulkReport.succeeded.length} succeeded · {bulkReport.failed.length} failed</strong><button className="tw-text-button" onClick={()=>setBulkReport(null)}>Dismiss result</button></div>{bulkReport.failed.length>0&&<><p>Failed tasks remain selected when visible. Review errors before retrying.</p><ul>{bulkReport.failed.map(f=><li key={f.id}><button type="button" className="tw-title" onClick={()=>open(f.id)}>{f.subject}</button><span>{f.message}</span></li>)}</ul></>}</div>}
    {view==="workload"?<TaskWorkload revision={revision} onDrill={drill}/>:view==="board"?<TaskBoard key={JSON.stringify([scope,assigned,filters])} filters={filters} scope={scope} assigned={assigned} revision={revision} role={role} actor={actor} editGrant={canEdit} busy={busy} onMove={moveTask} onOpen={open}/>:<>
    <div className="tw-list" aria-busy={!ready}>
      {!ready?<div className="tw-skeletons" role="status" aria-label="Loading tasks">{Array.from({length:5},(_,i)=><div key={i}/>)}</div>:error?<div className="tw-state" role="alert"><AlertCircle size={24}/><strong>Couldn't load tasks</strong><span>{error}</span><button className="tw-button" onClick={refresh}>Retry</button></div>:rows.length===0?<div className="tw-state"><ListChecks size={28}/><strong>No tasks found</strong><span>{Object.values(filters).some((v,i)=>i<4&&v)||assigned?"Try changing your filters.":"You're all caught up."}</span>{canCreate&&<button className="tw-button tw-primary" onClick={()=>setComposer({})}><Plus size={16}/> New task</button>}</div>:<>
        <div className="tw-column-head"><span>Task</span><span>Status</span><span>Priority</span><span>Progress</span><span>Due date</span><span>Assigned to</span><span>Actions</span></div>
        {groups.filter(group=>group.rows.length).map(group=><section key={group.id} className="tw-group" data-group={group.id}>
          <button type="button" className="tw-group-head" aria-expanded={!collapsed[group.id]} onClick={()=>setCollapsed(old=>({...old,[group.id]:!old[group.id]}))}><ChevronRight size={15} className={!collapsed[group.id]?"tw-expanded":""}/><strong>{group.label}</strong><span>{group.rows.length}</span></button>
          {!collapsed[group.id]&&group.rows.map(task=><TaskRow key={task.task_id} task={task} actor={actor} role={role} editGrant={canEdit} deleteGrant={canDelete} selectGrant={selectGrant} checked={selected.includes(task.task_id)} busy={busy} onSelect={()=>select(task.task_id)} onComplete={()=>completeTask(task)} onView={()=>open(task.task_id)} onEdit={()=>setComposer({task})} onDelete={()=>remove([task.task_id])}/>)}
        </section>)}
      </>}
    </div>
    {data&&<footer className="tw-footer"><span>Showing {total?((page-1)*LIMIT+1):0}–{Math.min(page*LIMIT,total)} of {total} · Groups on this page</span><div><button className="tw-button" type="button" disabled={page===1||busy} onClick={()=>setPage(p=>p-1)}><ChevronLeft size={16}/> Previous</button><button className="tw-button" type="button" disabled={page>=data.pagination.totalPages||busy} onClick={()=>setPage(p=>p+1)}>Next <ChevronRight size={16}/></button></div></footer>}
    </>}
    <AddTaskModal isOpen={Boolean(composer)} taskToEdit={composer?.task||null} template={composer?.template||null} onClose={()=>setComposer(null)} onSuccess={refresh}/>
    {templatesOpen&&<TaskTemplates manager={["ORG_ADMIN","ORG_SUPER_ADMIN"].includes(role)} canCreate={canCreate} onClose={()=>setTemplatesOpen(false)} onUse={template=>{setTemplatesOpen(false);setComposer({template});}}/>}
    {taskId&&<TaskInspector key={taskId} taskId={taskId} role={role} actor={actor} editGrant={canEdit} deleteGrant={canDelete} onClose={close} onChanged={refresh}/>}
  </section>;
}

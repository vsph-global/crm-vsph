import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Edit2, ExternalLink, History, Loader2, Save, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { api } from "../../utils/api.js";
import { canDoAction } from "../../utils/modules.js";
import CreationSurface from "../ui/CreationSurface.jsx";
import AddTaskModal from "../modals/AddTaskModal.jsx";
import AddContactModal from "../modals/AddContactModal.jsx";
import { taskLabel, taskEditable, taskMoves, dueLabel, mayRescheduleTask } from "./taskWorkspace.mjs";
import { localTaskDate } from "./taskCreationUtils.js";

const initialDraft=task=>({status:task.task_status,progress:task.task_progress??0,quantity:task.task_quantity??0,note:"",due:localTaskDate(task.task_due_date)});
function LinkedContact({id}) {
  const [result,setResult]=useState(null);
  useEffect(()=>{
    let active=true;
    api.get("/api/contacts/"+encodeURIComponent(id)).then(res=>{
      if(active)setResult({id,contact:res.success?res.data:null});
    }).catch(()=>{if(active)setResult({id,contact:null});});
    return ()=>{active=false;};
  },[id]);
  if(result?.id!==id)return <span>Loading contact…</span>;
  const contact=result.contact;
  if(!contact)return <span>Linked contact unavailable</span>;
  const name=[contact.contact_firstname,contact.contact_lastname].filter(Boolean).join(" ")||"Linked contact";
  return contact.contact_code?<Link className="tw-contact-link" to={"/v2/contacts/"+encodeURIComponent(contact.contact_code)}>{name} <ExternalLink size={13}/></Link>:<span>{name}</span>;
}
function Field({label,children}){return <div className="tw-inspector-field"><dt>{label}</dt><dd>{children||"—"}</dd></div>;}
export default function TaskInspector({taskId,role,actor,editGrant,deleteGrant,onClose,onChanged}) {
  const [result,setResult]=useState(null),[attempt,setAttempt]=useState(0),[draft,setDraft]=useState(null);
  const [tab,setTab]=useState("details"),[saving,setSaving]=useState(false),[error,setError]=useState("");
  const [editOpen,setEditOpen]=useState(false),[contactOpen,setContactOpen]=useState(false);
  const ready=result?.attempt===attempt;
  const task=ready?result.task:null;
  const editable=Boolean(task&&editGrant&&taskEditable(role,actor,task));
  const reschedule=Boolean(task&&mayRescheduleTask(role,actor,task,editGrant));
  const dirty=Boolean(task&&draft&&JSON.stringify(draft)!==JSON.stringify(initialDraft(task)));
  const canContact=canDoAction("CONTACTS","VIEW");
  useEffect(()=>{
    let active=true;
    api.get("/api/tasks/"+encodeURIComponent(taskId)).then(res=>{
      if(!res.success||!res.data)throw Error(res.message||"Task unavailable");
      if(active){setResult({attempt,task:res.data,error:""});setDraft(initialDraft(res.data));}
    }).catch(err=>{if(active)setResult({attempt,task:null,error:err.message||"Task unavailable"});});
    return ()=>{active=false;};
  },[taskId,attempt]);
  function close(){if(!saving&&(!dirty||window.confirm("Discard unsaved work update?")))onClose();}
  function reload(){setAttempt(n=>n+1);}
  function change(name,value){setDraft(old=>({...old,[name]:value}));setError("");}
  async function save(event){
    event.preventDefault();
    if(!editable||saving||!dirty)return;
    if(task.task_target!=null&&(draft.quantity===""||!Number.isInteger(Number(draft.quantity))||Number(draft.quantity)<0||Number(draft.quantity)>1000000000)){setError("Enter a nonnegative whole quantity.");return;}
    if(task.task_target==null&&(draft.progress===""||!Number.isInteger(Number(draft.progress))||Number(draft.progress)<0||Number(draft.progress)>100)){setError("Enter a whole number from 0 to 100.");return;}
    if(draft.status!==task.task_status&&!taskMoves(role,actor,task,editGrant,draft.quantity).includes(draft.status)){setError("This status change is not available.");return;}
    const payload={};
    if(draft.status!==task.task_status)payload.task_status=draft.status;
    if(task.task_target!=null){if(Number(draft.quantity)!==task.task_quantity){payload.task_quantity=Number(draft.quantity);payload.task_revision=task.task_revision;}}else if(Number(draft.progress)!==task.task_progress)payload.task_progress=Number(draft.progress);
    if(draft.note.trim())payload.note=draft.note.trim();
    if(reschedule&&draft.due!==localTaskDate(task.task_due_date)){
      if(draft.due&&!Number.isFinite(Date.parse(draft.due))){setError("Enter a valid due date.");return;}
      payload.task_due_date=draft.due?new Date(draft.due).toISOString():null;
    }
    if(!Object.keys(payload).length)return;
    setSaving(true);setError("");
    try{
      const response=await api.patch("/api/tasks/"+encodeURIComponent(taskId),payload);
      if(!response.success)throw Error(response.message||"Could not save update.");
      toast.success("Work update saved");onChanged();reload();setTab("activity");
    }catch(err){setError(err.message||"Could not save update.");}
    finally{setSaving(false);}
  }
  async function remove(){
    if(!deleteGrant||!taskEditable(role,actor,task)||saving||!window.confirm("Delete this task?"))return;
    setSaving(true);
    try{
      const res=await api.delete("/api/tasks/"+encodeURIComponent(taskId));
      if(!res.success)throw Error(res.message||"Could not delete task.");
      toast.success("Task deleted");onChanged();onClose();
    }catch(err){setError(err.message||"Could not delete task.");}
    finally{setSaving(false);}
  }
  const updates=task?.task_updates||[];
  return <>
    <CreationSurface isOpen onClose={close} title="Task details" busy={saving} footer={<div className="tw-inspector-footer"><button className="tw-button" type="button" disabled={saving} onClick={close}>Close</button>{editable&&<button className="tw-button tw-primary" type="submit" form="task-inspector-update" disabled={saving||!dirty}><Save size={16}/>{saving?"Saving…":"Save update"}</button>}</div>}>
      <div className="tw-inspector">
        {!ready?<div className="tw-state" role="status"><Loader2 size={22} className="tw-spin"/>Loading task</div>:!task?<div className="tw-state" role="alert"><strong>Task unavailable</strong><span>{result.error}</span><button className="tw-button" onClick={reload}>Retry</button></div>:<>
          <header className="tw-inspector-hero"><div className="tw-status" data-status={task.task_status}><span className="tw-dot"/>{taskLabel(task.task_status)}</div><h3>{task.task_subject||"Untitled task"}</h3><div className="tw-inspector-actions">
            {editable&&role!=="EMPLOYEE"&&<button className="tw-button" disabled={saving} onClick={()=>{if(!dirty||window.confirm("Discard unsaved work update?")){setDraft(initialDraft(task));setEditOpen(true);}}}><Edit2 size={15}/> Edit task</button>}
            {canDoAction("CONTACTS","CREATE")&&<button className="tw-button" disabled={saving} onClick={()=>setContactOpen(true)}>New contact</button>}
            {deleteGrant&&taskEditable(role,actor,task)&&<button className="tw-button tw-danger" disabled={saving} onClick={remove}><Trash2 size={15}/> Delete</button>}
          </div></header>
          <nav className="tw-inspector-tabs" aria-label="Task inspector sections"><button type="button" aria-pressed={tab==="details"} onClick={()=>setTab("details")}>Details</button><button type="button" aria-pressed={tab==="activity"} onClick={()=>setTab("activity")}>Activity ({updates.length})</button></nav>
          {tab==="details"?<div className="tw-inspector-section">
            <h4>Description</h4><p className="tw-inspector-description">{task.task_description||"No description"}</p>
            <dl className="tw-inspector-grid">
              {task.task_template_name&&<Field label="Template">{task.task_template_name}</Field>}{task.task_category&&<Field label="Category">{task.task_category}</Field>}{task.task_target!=null&&<Field label="Target">{(task.task_quantity??0)+" / "+task.task_target+" "+task.task_unit}</Field>}
              <Field label="Priority">{taskLabel(task.task_priority)}</Field><Field label="Progress">{task.task_status==="COMPLETED"?"Done":(task.task_progress??0)+"%"}</Field>
              <Field label="Assigned to">{task.user?.user_name||"Unassigned"}</Field><Field label="Assigned by">{task.task_assigned_by?.user_name}</Field>
              <Field label="Due date">{dueLabel(task.task_due_date)}</Field><Field label="Start date">{task.task_start_date?dueLabel(task.task_start_date):"—"}</Field>
              <Field label="Completed">{task.task_completed_at?dueLabel(task.task_completed_at):"—"}</Field><Field label="Created">{task.task_created_at?dueLabel(task.task_created_at):"—"}</Field>
              {canContact&&task.task_contact_fk&&<Field label="Linked contact"><LinkedContact id={task.task_contact_fk}/></Field>}
            </dl>
          </div>:<div className="tw-inspector-section"><h4>Work activity</h4>{updates.length===0?<p>No work updates recorded yet.</p>:<ol className="tw-activity">{updates.map(update=><li key={update.task_update_id}><History size={16}/><div><strong>{update.user?.user_name||"Unknown user"}</strong><span>{dueLabel(update.created_at)}</span>{update.previous_status!==update.new_status&&<p>{taskLabel(update.previous_status)} → {taskLabel(update.new_status)}</p>}{update.previous_progress!==update.new_progress&&<p>Progress {update.previous_progress??0}% → {update.new_progress??0}%</p>}{update.previous_quantity!==update.new_quantity&&<p>Quantity {update.previous_quantity??0} → {update.new_quantity??0}</p>}{update.note&&<p className="tw-inspector-description">{update.note}</p>}</div></li>)}</ol>}</div>}
          {editable&&draft?<form id="task-inspector-update" className="tw-inspector-section tw-update" onSubmit={save}>
            <h4>Work update</h4>
            <div className="creation-field"><label htmlFor="tw-update-status">Status</label><select id="tw-update-status" disabled={saving} value={draft.status} onChange={e=>change("status",e.target.value)}>{[task.task_status,...taskMoves(role,actor,task,editGrant,draft.quantity)].map(value=><option key={value} value={value}>{taskLabel(value)}</option>)}</select></div>
            {task.task_target!=null?<div className="creation-field"><label htmlFor="tw-update-quantity">Recorded quantity ({task.task_unit})</label><input id="tw-update-quantity" type="number" min="0" max="1000000000" step="1" value={draft.quantity} disabled={saving} onChange={e=>change("quantity",e.target.value)}/><span className="creation-help">Target {task.task_target} · {Math.min(100,Math.max(0,Math.floor((Number(draft.quantity)||0)*100/task.task_target)))}% · Completion is explicit.</span></div>:<div className="creation-field"><label htmlFor="tw-update-progress">Progress %</label><input id="tw-update-progress" type="number" min="0" max="100" step="1" value={draft.progress} disabled={saving} onChange={e=>change("progress",e.target.value)}/></div>}
            {reschedule&&<div className="creation-field"><label htmlFor="tw-update-due">Due date and time</label><input id="tw-update-due" type="datetime-local" disabled={saving} value={draft.due} onChange={e=>change("due",e.target.value)}/></div>}
            <div className="creation-field"><label htmlFor="tw-update-note">Work note</label><textarea id="tw-update-note" rows="3" value={draft.note} disabled={saving} onChange={e=>change("note",e.target.value)} placeholder="Record progress or a blocker"/></div>
          </form>:<p className="tw-inspector-section tw-muted">View-only task.</p>}
          {error&&<p className="tw-inspector-error" role="alert">{error}</p>}
        </>}
      </div>
    </CreationSurface>
    {editOpen&&task&&<AddTaskModal isOpen taskToEdit={task} onClose={()=>setEditOpen(false)} onSuccess={()=>{setEditOpen(false);reload();onChanged();}}/>}
    {contactOpen&&<AddContactModal isOpen onClose={()=>setContactOpen(false)} onSuccess={()=>setContactOpen(false)} contactToEdit={null}/>}
  </>;
}

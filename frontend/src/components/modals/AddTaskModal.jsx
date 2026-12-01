import {useEffect,useRef,useState} from "react";
import {Loader2} from "lucide-react";
import Button from "../ui/Button";
import CreationSurface from "../ui/CreationSurface";
import {api} from "../../utils/api";
import {currentOrgRole,canManageOrganization} from "../../utils/modules";
import {readSessionValue} from "../../utils/session.js";
import {assignableTaskUser} from "../contact/contactMotionUtils.js";
import {localTaskDate,taskDraft,taskErrors,taskPayload} from "../task/taskCreationUtils.js";
import toast from "react-hot-toast";

const statuses=["TODO","IN_PROGRESS","BLOCKED","COMPLETED"];
const priorities=["NORMAL","HIGH","LOW"];
const label=value=>value.replace(/_/g," ").toLowerCase().replace(/^./,c=>c.toUpperCase());
function TaskForm({isOpen,onClose,onSuccess,taskToEdit,template}){
  const role=currentOrgRole(),actor=readSessionValue("vsph_user_id")||"",manager=canManageOrganization();
  const [draft,setDraft]=useState(()=>{const values=taskDraft(taskToEdit,role,actor);return template&&!taskToEdit?{...values,task_subject:template.subject,task_description:template.description||"",task_priority:template.priority,task_due_date:template.due_days==null?"":localTaskDate(new Date(Date.now()+template.due_days*86400000)),task_status:"TODO",task_progress:0}:values;});
  const initial=useRef(JSON.stringify(draft)),lock=useRef(false);
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[errors,setErrors]=useState({});
  const [users,setUsers]=useState([]),[lookup,setLookup]=useState("loading"),[attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(!manager)return;
    let active=true;
    api.get("/api/users?limit=100").then(result=>{
      if(!result.success||!Array.isArray(result.data))throw Error("Assignees unavailable");
      if(active){setUsers(result.data.filter(user=>assignableTaskUser(user,role,taskToEdit?.tenant_fk)&&(role!=="ORG_ADMIN"||user.user_id!==actor)));setLookup("ready");}
    }).catch(()=>{if(active)setLookup("error");});
    return ()=>{active=false;};
  },[manager,role,actor,taskToEdit?.tenant_fk,attempt]);
  function change(key,value){setDraft(prev=>({...prev,[key]:value}));setErrors(prev=>({...prev,[key]:undefined}));}
  function close(){if(lock.current||busy)return;if(initial.current!==JSON.stringify(draft)&&!window.confirm("Discard unsaved task changes?"))return;onClose();}
  async function submit(event){
    event.preventDefault();if(lock.current||busy)return;
    const invalid=taskErrors(draft,role);
    setErrors(invalid);setError("");
    if(Object.keys(invalid).length){document.getElementById("task-field-"+Object.keys(invalid)[0])?.focus();return;}
    if(taskToEdit&&role==="EMPLOYEE"){setError("Use the task work-state or reschedule controls to update this task.");return;}
    lock.current=true;setBusy(true);
    try{
      const payload=taskPayload(draft,taskToEdit,role,actor);
      if(template&&!taskToEdit)payload.template_id=template.template_id;
      if(taskToEdit&&!Object.keys(payload).length){onClose();return;}
      const result=taskToEdit?await api.put("/api/tasks/"+taskToEdit.task_id,payload):await api.post("/api/tasks",payload);
      if(!result.success){setError(result.message||"Could not save task.");return;}
      toast.success(taskToEdit?"Task updated!":"Task created!");onSuccess();onClose();
    }catch(err){setError(err.message||"Could not save task.");}
    finally{lock.current=false;setBusy(false);}
  }
  const field=(name,title,type="text",extra={})=><div className="creation-field"><label htmlFor={"task-field-"+name}>{title}</label>
    <input id={"task-field-"+name} name={name} type={type} value={draft[name]} onChange={e=>change(name,e.target.value)}
      aria-required={name==="task_subject"||undefined} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name]?"task-error-"+name:undefined}
      data-creation-initial-focus={name==="task_subject"?"":undefined} {...extra}/>
    {errors[name]&&<p role="alert" id={"task-error-"+name}>{errors[name]}</p>}
  </div>;
  const choice=(name,title,values)=><div className="creation-field"><label htmlFor={"task-field-"+name}>{title}</label><select id={"task-field-"+name} disabled={Boolean(template&&!taskToEdit)} value={draft[name]} onChange={e=>change(name,e.target.value)}>{values.map(value=><option key={value} value={value}>{label(value)}</option>)}</select></div>;
  const assignee=draft.task_user_fk;
  return <CreationSurface isOpen={isOpen} busy={busy} variant="instant" onClose={close} title={taskToEdit?"Edit task":"New task"}
    footer={<><Button type="button" variant="secondary" disabled={busy} onClick={close}>Cancel</Button><Button type="submit" form="add-task-form" disabled={busy}>{busy?<><Loader2 size={16} className="animate-spin mr-2"/>Saving...</>:taskToEdit?"Save task":"Create task"}</Button></>}>
    <form id="add-task-form" onSubmit={submit} noValidate>
      {error&&<div role="alert" className="creation-account-error">{error}</div>}
      <fieldset disabled={busy} inert={busy||undefined} className="creation-quick-fields account-creation-fields task-creation-fields">
        {template&&<p className="creation-help">From {template.name}{template.target!=null?" · "+template.target+" "+template.unit:""}</p>}
        {field("task_subject","Subject *","text",{placeholder:"e.g. Follow up with client",readOnly:Boolean(template&&!taskToEdit)})}
        <div className="creation-field"><label htmlFor="task-field-task_description">Description</label><textarea id="task-field-task_description" rows={3} readOnly={Boolean(template&&!taskToEdit)} value={draft.task_description} onChange={e=>change("task_description",e.target.value)}/></div>
        {choice("task_priority","Priority",priorities)}
        {field("task_due_date","Due date and time","datetime-local")}
        {manager?<div className="creation-field"><label htmlFor="task-field-task_user_fk">Assigned to</label>
          <select id="task-field-task_user_fk" value={assignee} disabled={lookup!=="ready"} aria-invalid={Boolean(errors.task_user_fk)} aria-describedby={errors.task_user_fk?"task-error-task_user_fk":undefined} onChange={e=>change("task_user_fk",e.target.value)}>
            <option value="" disabled>Choose an employee</option>
            {role==="ORG_SUPER_ADMIN"&&actor&&<option value={actor}>Assign to me</option>}
            {assignee&&!(role==="ORG_SUPER_ADMIN"&&assignee===actor)&&!users.some(u=>u.user_id===assignee)&&<option value={assignee}>{taskToEdit?.user?.user_name||"Current assignee"}</option>}
            {users.filter(u=>!(role==="ORG_SUPER_ADMIN"&&u.user_id===actor)).map(u=><option key={u.user_id} value={u.user_id}>{u.user_name}{u.user_role==="ADMIN"?" (Admin)":""}</option>)}
          </select>
          {errors.task_user_fk&&<p id="task-error-task_user_fk" role="alert">{errors.task_user_fk}</p>}
          {lookup==="loading"&&<span role="status" className="creation-help">Loading assignees…</span>}
          {lookup==="error"&&<div className="creation-lookup-error"><span role="status">Assignees unavailable. Current selection retained.</span><button type="button" onClick={()=>{setLookup("loading");setAttempt(a=>a+1);}}>Retry assignees</button></div>}
        </div>:<span className="creation-help">This task will be assigned to you.</span>}
        {role!=="EMPLOYEE"&&!template&&taskToEdit?.task_target==null&&<div className="creation-field-row">{choice("task_status","Status",statuses)}{field("task_progress","Progress %","number",{min:0,max:100,step:1})}</div>}
      </fieldset>
    </form>
  </CreationSurface>;
}
export default function AddTaskModal(props){
  if(!props.isOpen)return null;
  return <TaskForm key={props.taskToEdit?.task_id||props.template?.template_id||"new"} {...props}/>;
}

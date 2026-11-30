import {useEffect,useRef,useState} from "react";
import {Loader2} from "lucide-react";
import Button from "../ui/Button";
import CreationSurface from "../ui/CreationSurface";
import {api} from "../../utils/api";
import {projectDraft,projectErrors,projectPayload} from "../project/projectCreationUtils.js";
import toast from "react-hot-toast";

function ProjectForm({isOpen,onClose,onSuccess,projectToEdit}){
  const [draft,setDraft]=useState(()=>projectDraft(projectToEdit));
  const initial=useRef(JSON.stringify(draft));
  const lock=useRef(false);
  const [busy,setBusy]=useState(false);
  const [errors,setErrors]=useState({});
  const [error,setError]=useState("");
  const [enums,setEnums]=useState({types:[],statuses:[]});
  const [lookup,setLookup]=useState("loading");
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    let active=true;
    api.get("/api/projects/enums").then(response=>{
      if(!response.success||!Array.isArray(response.data?.types)||!Array.isArray(response.data?.statuses))throw Error("Project options unavailable");
      if(active){setEnums(response.data);setLookup("ready");}
    }).catch(()=>{if(active)setLookup("error");});
    return ()=>{active=false;};
  },[attempt]);
  function change(name,value){
    setDraft(prev=>({...prev,[name]:value}));
    setErrors(prev=>({...prev,[name]:undefined}));
  }
  function close(){
    if(lock.current||busy)return;
    if(initial.current!==JSON.stringify(draft)&&!window.confirm("Discard unsaved project changes?"))return;
    onClose();
  }
  async function submit(event){
    event.preventDefault();
    if(lock.current||busy)return;
    const validation=projectErrors(draft);
    setErrors(validation);setError("");
    if(Object.keys(validation).length){
      requestAnimationFrame(()=>document.getElementById("project-field-"+Object.keys(validation)[0])?.focus());return;
    }
    lock.current=true;setBusy(true);
    try{
      const payload=projectPayload(draft,projectToEdit?JSON.parse(initial.current):null);
      if(projectToEdit&&!Object.keys(payload).length){onClose();return;}
      const result=projectToEdit?await api.put("/api/projects/"+projectToEdit.project_id,payload):await api.post("/api/projects",payload);
      if(!result.success){setError(result.message||"Could not save project.");return;}
      toast.success(projectToEdit?"Project updated successfully!":"Project created successfully!");
      onSuccess();onClose();
    }catch(err){setError(err.message||"Could not save project.");}
    finally{lock.current=false;setBusy(false);}
  }
  const field=(name,label,type="text",placeholder="")=>{
    const id="project-field-"+name;
    return <div className="creation-field"><label htmlFor={id}>{label}</label>
      <input id={id} name={name} type={type} placeholder={placeholder} value={draft[name]} onChange={e=>change(name,e.target.value)}
        data-creation-initial-focus={name==="project_location"?"":undefined} aria-required={name==="project_location"||undefined}
        aria-invalid={Boolean(errors[name])} aria-describedby={errors[name]?id+"-error":undefined}/>
      {errors[name]&&<p id={id+"-error"} role="alert">{errors[name]}</p>}
    </div>;
  };
  const choice=(name,label,values)=><div className="creation-field"><label htmlFor={"project-field-"+name}>{label}</label>
    <select id={"project-field-"+name} value={draft[name]} disabled={lookup!=="ready"} onChange={e=>change(name,e.target.value)}>
      <option value="">Not specified</option>
      {Array.from(new Set([...values,...(draft[name]?[draft[name]]:[])])).map(value=><option key={value} value={value}>{value.replace(/_/g," ").toLowerCase().replace(/^./,c=>c.toUpperCase())}</option>)}
    </select>
  </div>;
  return <CreationSurface isOpen={isOpen} busy={busy} onClose={close} title={projectToEdit?"Edit project":"New project"}
    headerActions={<p>Only location is required.</p>}
    footer={<><Button type="button" variant="secondary" disabled={busy} onClick={close}>Cancel</Button><Button type="submit" form="add-project-form" disabled={busy}>{busy?<><Loader2 size={16} className="animate-spin mr-2"/>Saving...</>:projectToEdit?"Save project":"Create project"}</Button></>}>
    <form id="add-project-form" onSubmit={submit} noValidate>
      {error&&<div role="alert" className="creation-account-error">{error}</div>}
      <fieldset disabled={busy} inert={busy||undefined} className="creation-quick-fields account-creation-fields">
        {field("project_location","Location *","text","City or venue")}
        {field("project_name","Project name","text","e.g. Q3 Launch")}
        {field("project_date","Project date","date")}
        <div className="creation-field-row">{choice("project_type","Type",enums.types)}{choice("project_is_active","Status",enums.statuses)}</div>
        {lookup==="loading"&&<p role="status" className="creation-help">Loading project options…</p>}
        {lookup==="error"&&<div className="creation-lookup-error"><span role="status">Project options unavailable. Existing selections are retained.</span><button type="button" onClick={()=>{setLookup("loading");setAttempt(a=>a+1);}}>Retry project options</button></div>}
      </fieldset>
    </form>
  </CreationSurface>;
}
export default function AddProjectModal(props){
  if(!props.isOpen)return null;
  return <ProjectForm key={props.projectToEdit?.project_id||"new"} {...props}/>;
}

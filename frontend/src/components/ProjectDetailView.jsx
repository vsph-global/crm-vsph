import { useEffect, useLayoutEffect, useState, useRef, useId } from "react";
import { api } from "../utils/api";
import toast from "react-hot-toast";
import { Layers, Plus, MoreHorizontal } from "lucide-react";
import AddTaskModal from "./modals/AddTaskModal";
import ActivityFeed from "./ActivityFeed";
import { canDoAction } from "../utils/modules";
import {projectDateLabel} from "./project/projectListUtils.mjs";
import { RecordHeader, RecordHighlights, RecordField, RecordLayout, RecordTabs, RecordSection, RecordFields, RecordContext, RecordStatus, RecordLoading } from "./record-detail/RecordDetailLayout.jsx";

const ProjectDetail = ({ onClose, projectId, onEdit }) => {
  const canCreateTask = canDoAction("TASKS", "CREATE");
  const canEdit = canDoAction("PROJECTS", "EDIT");
  const canDelete = canDoAction("PROJECTS", "DELETE");
  const canViewActivity=canDoAction("PROJECTS","VIEW")&&(canDoAction("CONTACTS","VIEW")||canDoAction("TASKS","VIEW"));
  const [projData, setProjData] = useState(null);
  const [loading, setLoading] = useState(Boolean(projectId));
  const [activeTab, setActiveTab] = useState("Details");
  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [deleting,setDeleting]=useState(false);
  const mounted=useRef(false);
  useLayoutEffect(()=>{
    mounted.current=true;
    return ()=>{mounted.current=false;};
  },[]);
  const deleteLock=useRef(false),actionsRoot=useRef(null),actionsTrigger=useRef(null),actionsMenu=useRef(null),actionsId=useId();
  useEffect(()=>{
    if(!moreMenuOpen)return;
    actionsMenu.current?.querySelector("button")?.focus();
    const outside=event=>{if(!actionsRoot.current?.contains(event.target))setMoreMenuOpen(false);};
    const escape=event=>{if(event.key==="Escape"){event.preventDefault();setMoreMenuOpen(false);actionsTrigger.current?.focus();}};
    document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);
    return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};
  },[moreMenuOpen]);

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    api.get("/api/projects/" + encodeURIComponent(projectId))
      .then(res => {
        if (active && res?.success && res.data?.project_id === projectId) setProjData(res.data);
      })
      .catch(() => { if (active) setProjData(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [projectId]);

  if(loading||!projData)return <div className="crm-record-workspace"><RecordHeader module="Projects" onBack={onClose}/>{loading?<RecordLoading label="Loading project…"/>:<div role="status" className="py-12 text-center">Project not found or unavailable.</div>}</div>;
  const name=projData.project_name || "Project";
  const location=projData.project_location || "Not set";
  const type=projData.project_type || "Not set";
  const date=projectDateLabel(projData.project_date);
  const status=projData.project_is_active || "Not set";
  const statusValue=<RecordStatus tone={status==="ACTIVE"?"green":status==="INACTIVE"?"red":"neutral"}>{status}</RecordStatus>;
  const tabs=[["Details","Details"],...(canViewActivity?[["Activity","Activity"]]:[])];
  const selected=tabs.some(([id])=>id===activeTab)?activeTab:"Details";
  const remove=async()=>{
    if(!canDelete||deleteLock.current)return;
    setMoreMenuOpen(false);actionsTrigger.current?.focus();
    if(!window.confirm(`Delete project "${projData.project_name}"?`))return;
    deleteLock.current=true;setDeleting(true);
    try{
      const response=await api.post("/api/projects/delete",{ids:[projectId]});
      if(response?.success&&response.deletedCount===1)toast.success("Project deleted");
      else toast.error("Deletion could not be confirmed. Returning to refreshed list.");
      if(mounted.current)onClose();
    }catch{toast.error("Could not confirm deletion. Please try again.");}
    finally{deleteLock.current=false;if(mounted.current)setDeleting(false);}
  };
  const actions=<>
    {canEdit&&<button type="button" className="crm-record-button" disabled={deleting} onClick={()=>onEdit?.(projData)}>Edit Project</button>}
    {canCreateTask&&<button type="button" className="crm-record-button" data-primary disabled={deleting} onClick={()=>setAddTaskOpen(true)}><Plus size={18} aria-hidden="true"/>New Task</button>}
    {canDelete&&<div ref={actionsRoot} className="crm-record-menu-anchor" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setMoreMenuOpen(false);}}>
      <button ref={actionsTrigger} type="button" className="crm-record-button" data-icon aria-label="Project actions" aria-expanded={moreMenuOpen} aria-controls={moreMenuOpen?actionsId:undefined} disabled={deleting} onClick={()=>setMoreMenuOpen(value=>!value)}><MoreHorizontal size={20} aria-hidden="true"/></button>
      {moreMenuOpen&&<div ref={actionsMenu} id={actionsId} role="group" aria-label="Project actions" className="pl-detail-actions crm-record-action-menu absolute right-0 top-full mt-2 w-48 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-50">
        <button type="button" disabled={deleting} className="w-full text-left px-4 py-3 text-sm text-rose-700 hover:bg-rose-50" onClick={remove}>Delete Project</button>
      </div>}
    </div>}
  </>;
  return <>
    <RecordLayout header={<RecordHeader module="Projects" title={name} subtitle={status} onBack={onClose} actions={actions}>
      <RecordHighlights>
        <RecordField label="Location">{location}</RecordField>
        <RecordField label="Type">{type}</RecordField>
        <RecordField label="Date">{date}</RecordField>
        <RecordField label="Status">{statusValue}</RecordField>
      </RecordHighlights>
    </RecordHeader>} sidebar={<RecordContext title="Project info" icon={Layers}>
      <RecordField label="Type">{type}</RecordField>
      <RecordField label="Location">{location}</RecordField>
      <RecordField label="Date">{date}</RecordField>
      <RecordField label="Status">{statusValue}</RecordField>
    </RecordContext>}>
      <RecordTabs label="Project views" options={tabs} value={selected} onChange={setActiveTab}/>
      {selected==="Details"&&<RecordSection title="Project information"><RecordFields>
        <RecordField label="Project name">{name}</RecordField>
        <RecordField label="Type">{type}</RecordField>
        <RecordField label="Location">{location}</RecordField>
        <RecordField label="Date">{date}</RecordField>
        <RecordField label="Status">{statusValue}</RecordField>
        <RecordField label="Created">{projData.project_created_at?new Date(projData.project_created_at).toLocaleString("en-GB"):"Not set"}</RecordField>
      </RecordFields></RecordSection>}
      {selected==="Activity"&&canViewActivity&&<ActivityFeed entity="project" id={projectId}/>}
    </RecordLayout>
    {addTaskOpen&&<AddTaskModal isOpen={addTaskOpen} onClose={()=>setAddTaskOpen(false)} onSuccess={()=>setAddTaskOpen(false)} taskToEdit={null}/>}
  </>;
};

// Reset record-local state when a different record is opened or the view closes.
export default function ProjectDetailView(props) {
  if (!props.isOpen) return null;
  return <ProjectDetail key={props.projectId || "none"} {...props}/>;
}

import { useEffect, useLayoutEffect, useState, useRef, useId } from "react";
import { api } from "../utils/api";
import toast from "react-hot-toast";
import { Plus, Briefcase, Building2, MoreHorizontal } from "lucide-react";
import AddContactModal from "./modals/AddContactModal";
import ActivityFeed from "./ActivityFeed";
import { canDoAction } from "../utils/modules";
import {closeDateLabel,opportunityAmountLabel,opportunityCloseContext} from "./opportunity/opportunityListUtils.mjs";
import OpportunityRelation from "./opportunity/OpportunityRelation.jsx";
import { RecordHeader, RecordHighlights, RecordField, RecordLayout, RecordTabs, RecordSection, RecordFields, RecordContext, RecordStatus, RecordLoading } from "./record-detail/RecordDetailLayout.jsx";

const STAGE_TONES = { PITCH_DONE:"blue", FOLLOW_UP:"cyan", CONTRACT_OUT:"amber", CLOSED_WON:"green", CLOSED_LOST:"red" };

const OpportunityDetail = ({ isOpen, onClose, opportunityId, onEdit }) => {
  const canViewAccounts=canDoAction("ACCOUNTS","VIEW");
  const canViewContacts=canDoAction("CONTACTS","VIEW");
  const canCreateContact = canDoAction("CONTACTS", "CREATE");
  const canEdit = canDoAction("OPPORTUNITIES", "EDIT");
  const canDelete = canDoAction("OPPORTUNITIES", "DELETE");
  const [oppData, setOppData] = useState(null);
  const [loading, setLoading] = useState(Boolean(opportunityId));
  const [failure,setFailure]=useState(false);
  const [retry,setRetry]=useState(0);
  const [activeTab, setActiveTab] = useState("Details");
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [deleting,setDeleting]=useState(false);
  const mounted=useRef(false);
  useLayoutEffect(()=>{
    mounted.current=true;
    return ()=>{mounted.current=false;};
  },[]);
  const deleteLock=useRef(false),menuRoot=useRef(null),menuTrigger=useRef(null),menuId=useId();
  useEffect(()=>{
    if(!moreMenuOpen)return;
    menuRoot.current?.querySelector("[data-detail-action]")?.focus();
    const outside=event=>{if(!menuRoot.current?.contains(event.target))setMoreMenuOpen(false);};
    const escape=event=>{if(event.key==="Escape"){setMoreMenuOpen(false);menuTrigger.current?.focus();}};
    document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);
    return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};
  },[moreMenuOpen]);
  const remove=async()=>{
    if(!canDelete||deleteLock.current||!oppData)return;
    setMoreMenuOpen(false);menuTrigger.current?.focus();
    if(!window.confirm("Permanently delete "+oppData.opportunity_name+"? This cannot be undone."))return;
    deleteLock.current=true;setDeleting(true);
    try{
      const response=await api.delete("/api/opportunities/"+encodeURIComponent(opportunityId));
      if(response?.success!==true||response.deletedCount!==1)throw Error("Unconfirmed deletion");
      toast.success("Opportunity deleted");if(mounted.current)onClose?.();
    }catch{
      toast.error("Deletion could not be confirmed. Refreshing opportunity.");
      if(mounted.current){setOppData(null);setFailure(false);setLoading(true);setRetry(value=>value+1);}
    }finally{deleteLock.current=false;if(mounted.current)setDeleting(false);}
  };

  useEffect(() => {
    if (!opportunityId) return;
    let active=true;
    api.get("/api/opportunities/"+encodeURIComponent(opportunityId))
      .then(res=>{if(active){if(res?.success&&res.data?.opportunity_id===opportunityId)setOppData(res.data);else setFailure(true);}})
      .catch(error=>{if(active)setFailure(error.status===404?"missing":true);})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[opportunityId,retry]);

  if (!isOpen) return null;
  const closeContext=opportunityCloseContext(oppData?.opportunity_close_date,oppData?.opportunity_stage);

  const name=oppData?.opportunity_name || "Opportunity";
  const stage=oppData?.opportunity_stage?.replace(/_/g," ") || "Not set";
  const owner=oppData?.opportunity_owner?.user_name || "Not set";
  const stageValue=<RecordStatus tone={STAGE_TONES[oppData?.opportunity_stage]}>{stage}</RecordStatus>;
  const date=closeDateLabel(oppData?.opportunity_close_date);
  const tabs=[["Details","Details"],...(canViewContacts?[["Activity","Activity"]]:[])];
  const selected=tabs.some(([id])=>id===activeTab)?activeTab:"Details";
  const actions=<>
    {canEdit&&<button type="button" className="crm-record-button" disabled={deleting} onClick={()=>onEdit?.(oppData)}>Edit opportunity</button>}
    {canCreateContact&&<button type="button" className="crm-record-button" data-primary disabled={deleting} onClick={()=>setAddContactOpen(true)}><Plus size={18} aria-hidden="true"/>New Contact</button>}
    {canDelete&&<div ref={menuRoot} className="crm-record-menu-anchor" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setMoreMenuOpen(false);}}>
      <button ref={menuTrigger} type="button" className="crm-record-button" data-icon disabled={deleting} aria-label="Opportunity actions" aria-expanded={moreMenuOpen} aria-controls={moreMenuOpen?menuId:undefined} onClick={()=>setMoreMenuOpen(value=>!value)}><MoreHorizontal size={20} aria-hidden="true"/></button>
      {moreMenuOpen&&<div id={menuId} role="group" aria-label="Opportunity actions" className="crm-record-action-menu absolute right-0 top-full mt-2 w-48 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-50">
        <button data-detail-action type="button" className="w-full text-left px-4 py-3 text-sm text-rose-700 hover:bg-rose-50" onClick={remove}>Delete Opportunity</button>
      </div>}
    </div>}
  </>;
  const back=<RecordHeader module="Opportunities" onBack={onClose}/>;
  if(loading||!oppData)return <div className="crm-record-workspace">{back}{loading?<RecordLoading label="Loading opportunity…"/>:<div className="py-12 text-center">{failure==="missing"?"Opportunity not found.":<div role="alert" className="flex flex-col items-center gap-3"><span>Unable to load opportunity.</span><button type="button" className="crm-record-button" onClick={()=>{setFailure(false);setLoading(true);setRetry(value=>value+1);}}>Retry</button></div>}</div>}</div>;
  return <>
    <RecordLayout header={<RecordHeader module="Opportunities" title={name} subtitle={stage} onBack={onClose} actions={actions}>
      <RecordHighlights>
        <RecordField label="Close date">{date}{closeContext&&<span className="crm-record-secondary">{closeContext.label}</span>}</RecordField>
        <RecordField label="Owner">{owner}</RecordField>
        {canViewAccounts&&<RecordField label="Account"><OpportunityRelation record={oppData} kind="account"/></RecordField>}
        <RecordField label="Deal value">{opportunityAmountLabel(oppData.opportunity_value,oppData.opportunity_currency)}</RecordField>
        <RecordField label="Stage">{stageValue}</RecordField>
      </RecordHighlights>
    </RecordHeader>} sidebar={<>
      {(canViewAccounts||canViewContacts)&&<RecordContext title="Related records" icon={Building2}>
        {canViewAccounts&&<RecordField label="Account"><OpportunityRelation record={oppData} kind="account"/></RecordField>}
        {canViewContacts&&<RecordField label="Contact"><OpportunityRelation record={oppData} kind="contact"/></RecordField>}
      </RecordContext>}
      <RecordContext title="Commercial context" icon={Briefcase}>
        <RecordField label="Owner">{owner}</RecordField>
        <RecordField label="Stage">{stageValue}</RecordField>
        <RecordField label="Close date">{date}</RecordField>
      </RecordContext>
    </>}>
      <RecordTabs label="Opportunity views" options={tabs} value={selected} onChange={setActiveTab}/>
      {selected==="Details"&&<RecordSection title="Opportunity information"><RecordFields>
        <RecordField label="Opportunity name">{name}</RecordField>
        <RecordField label="Stage">{stageValue}</RecordField>
        <RecordField label="Close date">{date}</RecordField>
        <RecordField label="Owner">{owner}</RecordField>
        {canViewAccounts&&<RecordField label="Account"><OpportunityRelation record={oppData} kind="account"/></RecordField>}
        {canViewContacts&&<RecordField label="Contact"><OpportunityRelation record={oppData} kind="contact"/></RecordField>}
        <RecordField label="Created">{oppData.opportunity_created_at?new Date(oppData.opportunity_created_at).toLocaleString("en-GB"):"Not set"}</RecordField>
      </RecordFields></RecordSection>}
      {selected==="Activity"&&canViewContacts&&<ActivityFeed entity="opportunity" id={opportunityId}/>}
      {oppData.opportunity_next_step&&<RecordSection title="Next step"><p>{oppData.opportunity_next_step}</p></RecordSection>}
    </RecordLayout>
    {addContactOpen&&<AddContactModal isOpen={addContactOpen} onClose={()=>setAddContactOpen(false)} onSuccess={()=>setAddContactOpen(false)} contactToEdit={null}/>}
  </>;
};

export default function OppDetailView(props){
  if(!props.isOpen)return null;
  return <OpportunityDetail key={props.opportunityId||"none"} {...props}/>;
}

import { useEffect, useLayoutEffect, useState, useRef, useId } from "react";
import toast from "react-hot-toast";
import { api } from "../utils/api";
import { Megaphone, Plus, MoreHorizontal } from "lucide-react";
import AddContactModal from "./modals/AddContactModal";
import ActivityFeed from "./ActivityFeed";
import { campaignDetailCountLabel, deleteCampaignIds } from "./campaign/campaignListUtils.mjs";
import { canDoAction } from "../utils/modules";
import { RecordHeader, RecordHighlights, RecordField, RecordLayout, RecordTabs, RecordSection, RecordFields, RecordContext, RecordLoading } from "./record-detail/RecordDetailLayout.jsx";

const CampaignDetail = ({ onClose, campaignId, onEdit }) => {
  const canViewContacts=canDoAction("CONTACTS","VIEW");
  const canViewOpportunities=canDoAction("OPPORTUNITIES","VIEW");
  const canViewActivity=canViewContacts||canDoAction("TASKS","VIEW");
  const canCreateContact = canDoAction("CONTACTS", "CREATE");
  const canEdit = canDoAction("CAMPAIGNS", "EDIT");
  const canDelete = canDoAction("CAMPAIGNS", "DELETE");
  const [campData, setCampData] = useState(null);
  const [loading, setLoading] = useState(Boolean(campaignId));
  const [activeTab, setActiveTab] = useState("Details");
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [deleting,setDeleting]=useState(false);
  const mounted=useRef(false);
  useLayoutEffect(()=>{
    mounted.current=true;
    return ()=>{mounted.current=false;};
  },[]);
  const deleteLock=useRef(false);
  const actionsRef=useRef(null),triggerRef=useRef(null),menuId=useId();
  useEffect(()=>{
    if(!moreMenuOpen)return;
    actionsRef.current?.querySelector("button[data-campaign-action]")?.focus();
    const outside=event=>{if(!actionsRef.current?.contains(event.target))setMoreMenuOpen(false);};
    const key=event=>{if(event.key==="Escape"){event.preventDefault();setMoreMenuOpen(false);triggerRef.current?.focus();}};
    document.addEventListener("pointerdown",outside);document.addEventListener("keydown",key);
    return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",key);};
  },[moreMenuOpen]);

  useEffect(() => {
    if (!campaignId) return;
    let active=true;
    api.get("/api/campaigns/"+encodeURIComponent(campaignId))
      .then(res=>{if(active){setCampData(res?.success&&res.data?.campaign_id===campaignId?res.data:null);setLoading(false);}})
      .catch(()=>{if(active){setCampData(null);setLoading(false);}});
    return ()=>{active=false;};
  }, [campaignId]);

  const contactCount=campaignDetailCountLabel(campData?._count?.contacts,canViewContacts);
  const opportunityCount=campaignDetailCountLabel(campData?._count?.opportunities,canViewOpportunities);

  if(loading||!campData)return <div className="crm-record-workspace"><RecordHeader module="Campaigns" onBack={onClose}/>{loading?<RecordLoading label="Loading campaign…"/>:<div role="status" className="py-12 text-center">Campaign unavailable or not found.</div>}</div>;
  const name=campData.campaign_name||"Campaign";
  const owner=campData.user?.user_name||"Not set";
  const created=campData.campaign_created_at?new Date(campData.campaign_created_at).toLocaleDateString():"Not set";
  const tabs=[["Details","Details"],...(canViewContacts?[["Contacts",`Contacts (${contactCount})`]]:[]),...(canViewOpportunities?[["Opportunities",`Opportunities (${opportunityCount})`]]:[]),...(canViewActivity?[["Activity","Activity"]]:[])];
  const selected=tabs.some(([id])=>id===activeTab)?activeTab:"Details";
  const remove=async()=>{
    if(!canDelete||deleteLock.current)return;
    setMoreMenuOpen(false);triggerRef.current?.focus();
    if(!window.confirm('Delete campaign "'+campData.campaign_name+'"?'))return;
    deleteLock.current=true;setDeleting(true);
    try{
      const {deleted}=await deleteCampaignIds([campaignId],id=>api.delete("/api/campaigns/"+encodeURIComponent(id)));
      if(deleted.length===1){toast.success("Campaign deleted");if(mounted.current)onClose();}
      else toast.error("Deletion could not be confirmed. Reopen the list to verify or retry.");
    }finally{deleteLock.current=false;if(mounted.current)setDeleting(false);}
  };
  const actions=<>
    {canEdit&&<button type="button" className="crm-record-button" disabled={deleting} onClick={()=>onEdit?.(campData)}>Edit Campaign</button>}
    {canCreateContact&&<button type="button" className="crm-record-button" data-primary disabled={deleting} onClick={()=>setAddContactOpen(true)}><Plus size={18} aria-hidden="true"/>New Contact</button>}
    {canDelete&&<div className="crm-record-menu-anchor" ref={actionsRef} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setMoreMenuOpen(false);}}>
      <button ref={triggerRef} type="button" aria-label="Campaign actions" aria-expanded={moreMenuOpen} aria-controls={moreMenuOpen?menuId:undefined} disabled={deleting} className="crm-record-button" data-icon onClick={()=>setMoreMenuOpen(open=>!open)}><MoreHorizontal size={20} aria-hidden="true"/></button>
      {moreMenuOpen&&<div id={menuId} role="group" aria-label="Campaign actions menu" className="crm-record-action-menu absolute right-0 top-full mt-2 w-48 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-50">
        <button data-campaign-action type="button" className="w-full text-left px-4 py-3 text-sm text-rose-700 hover:bg-rose-50" onClick={remove}>Delete Campaign</button>
      </div>}
    </div>}
  </>;
  return <>
    <RecordLayout header={<RecordHeader module="Campaigns" title={name} subtitle="Campaign" onBack={onClose} actions={actions}>
      <RecordHighlights>
        <RecordField label="Owner">{owner}</RecordField>
        <RecordField label="Contacts">{contactCount}</RecordField>
        <RecordField label="Opportunities">{opportunityCount}</RecordField>
        <RecordField label="Created">{created}</RecordField>
      </RecordHighlights>
    </RecordHeader>} sidebar={<RecordContext title="Campaign info" icon={Megaphone}>
      <RecordField label="Owner">{owner}</RecordField>
      <RecordField label="Contacts">{contactCount}</RecordField>
      <RecordField label="Opportunities">{opportunityCount}</RecordField>
    </RecordContext>}>
      <RecordTabs label="Campaign views" options={tabs} value={selected} onChange={setActiveTab}/>
      {selected==="Details"&&<RecordSection title="Campaign information"><RecordFields>
        <RecordField label="Campaign name">{name}</RecordField>
        <RecordField label="Owner">{owner}</RecordField>
        <RecordField label="Contacts">{contactCount}</RecordField>
        <RecordField label="Opportunities">{opportunityCount}</RecordField>
        <RecordField label="Created">{campData.campaign_created_at?new Date(campData.campaign_created_at).toLocaleString("en-GB"):"Not set"}</RecordField>
      </RecordFields></RecordSection>}
      {selected==="Contacts"&&canViewContacts&&(
        Array.isArray(campData.contacts)&&campData.contacts.length>0?<ul className="crm-record-related-list" aria-label="Campaign contacts">
          {campData.contacts.map(contact=><li key={contact.contact_id}>
            <div><strong>{contact.contact_firstname} {contact.contact_lastname}</strong><span>{contact.contact_professional_email||"No email"}</span></div>
            <span>{contact.contact_call_status?.replace(/_/g," ")||"Not set"}</span>
          </li>)}
        </ul>:<p className="crm-record-empty" role="status">{Array.isArray(campData.contacts)?"No contacts linked to this campaign.":"Contacts unavailable."}</p>
      )}
      {selected==="Opportunities"&&canViewOpportunities&&(
        Array.isArray(campData.opportunities)&&campData.opportunities.length>0?<ul className="crm-record-related-list" aria-label="Campaign opportunities">
          {campData.opportunities.map(opportunity=><li key={opportunity.opportunity_id}>
            <div><strong>{opportunity.opportunity_name}</strong><span>{opportunity.opportunity_stage?.replace(/_/g," ")||"No stage"}</span></div>
            <span>{opportunity.opportunity_close_date?new Date(opportunity.opportunity_close_date).toLocaleDateString():"No close date"}</span>
          </li>)}
        </ul>:<p className="crm-record-empty" role="status">{Array.isArray(campData.opportunities)?"No opportunities linked to this campaign.":"Opportunities unavailable."}</p>
      )}
      {selected==="Activity"&&canViewActivity&&<ActivityFeed entity="campaign" id={campaignId}/>}
    </RecordLayout>
    {addContactOpen&&<AddContactModal isOpen={addContactOpen} onClose={()=>setAddContactOpen(false)} onSuccess={()=>setAddContactOpen(false)} contactToEdit={null}/>}
  </>;
};

export default function CampaignDetailView(props) {
  if(!props.isOpen)return null;
  return <CampaignDetail key={props.campaignId||"none"} {...props}/>;
}

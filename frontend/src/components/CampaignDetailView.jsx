import React, { useEffect, useState, useRef } from "react";
import toast from "react-hot-toast";
import { api } from "../utils/api";
import { Megaphone, Users, Calendar, Edit2, MoreHorizontal } from "lucide-react";
import Button from "./ui/Button";
import AddContactModal from "./modals/AddContactModal";
import ActivityFeed from "./ActivityFeed";
import Breadcrumbs from "./ui/Breadcrumbs";
import { campaignDetailCountLabel, deleteCampaignIds } from "./campaign/campaignListUtils.mjs";
import { canDoAction } from "../utils/modules";

const CampaignDetailView = ({ isOpen, onClose, campaignId, onEdit }) => {
  const canViewContacts=canDoAction("CONTACTS","VIEW");
  const canViewOpportunities=canDoAction("OPPORTUNITIES","VIEW");
  const canViewActivity=canViewContacts||canDoAction("TASKS","VIEW");
  const canCreateContact = canDoAction("CONTACTS", "CREATE");
  const canEdit = canDoAction("CAMPAIGNS", "EDIT");
  const canDelete = canDoAction("CAMPAIGNS", "DELETE");
  const [campData, setCampData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("Details");
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [deleting,setDeleting]=useState(false);
  const deleteLock=useRef(false);
  const actionsRef=useRef(null),triggerRef=useRef(null);
  useEffect(()=>{
    if(!moreMenuOpen)return;
    actionsRef.current?.querySelector("button[data-campaign-action]")?.focus();
    const outside=event=>{if(!actionsRef.current?.contains(event.target))setMoreMenuOpen(false);};
    const key=event=>{if(event.key==="Escape"){event.preventDefault();setMoreMenuOpen(false);triggerRef.current?.focus();}};
    document.addEventListener("pointerdown",outside);document.addEventListener("keydown",key);
    return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",key);};
  },[moreMenuOpen]);

  useEffect(() => {
    if (!isOpen || !campaignId) return;
    let active=true;
    api.get("/api/campaigns/"+encodeURIComponent(campaignId))
      .then(res=>{if(active){setCampData(res.success?res.data:null);setLoading(false);}})
      .catch(()=>{if(active){setCampData(null);setLoading(false);}});
    return ()=>{active=false;};
  }, [isOpen, campaignId]);

  const contactCount=campaignDetailCountLabel(campData?._count?.contacts,canViewContacts);
  const opportunityCount=campaignDetailCountLabel(campData?._count?.opportunities,canViewOpportunities);

  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-slate-50 font-sans animate-fade-in">
      <div className="flex-1 overflow-y-auto bg-slate-50">
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : campData ? (
          <div className="w-full mx-auto p-4 md:p-6 space-y-4">
            {/* Header Section */}
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4 pb-0">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <Breadcrumbs
                    items={[
                      { label: "Campaigns", path: "/v2/campaigns" },
                      { label: campData.campaign_name || "Campaign", current: true },
                    ]}
                  />
                  <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3 tracking-tight">
                    {campData.campaign_name}
                  </h1>
                  <p className="text-[11px] font-semibold text-slate-500 mt-1 uppercase tracking-wider">
                    Campaign
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {canCreateContact && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => { setAddContactOpen(true); }}
                      className="gap-2 font-semibold bg-blue-600 hover:bg-blue-700"
                    >
                      <Users size={16} /> New Contact
                    </Button>
                  )}
                  {(canEdit||canDelete)&&<div className="relative" ref={actionsRef} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setMoreMenuOpen(false);}}>
                    <button ref={triggerRef} type="button" aria-label="Campaign actions" aria-expanded={moreMenuOpen} disabled={deleting} className="cl-button" onClick={()=>setMoreMenuOpen(open=>!open)}><MoreHorizontal size={16} aria-hidden="true"/></button>
                    {moreMenuOpen&&<div role="group" aria-label="Campaign actions menu" className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-50">
                      {canEdit&&<button data-campaign-action type="button" className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" onClick={()=>{setMoreMenuOpen(false);onEdit?.(campData);}}>Edit Campaign</button>}
                      {canDelete&&<button data-campaign-action type="button" className="w-full text-left px-4 py-2 text-sm text-rose-600 hover:bg-rose-50" onClick={async()=>{
                        setMoreMenuOpen(false);triggerRef.current?.focus();
                        if(deleteLock.current||!window.confirm('Delete campaign "'+campData.campaign_name+'"?'))return;
                        deleteLock.current=true;setDeleting(true);
                        try{
                          const {deleted}=await deleteCampaignIds([campaignId],id=>api.delete("/api/campaigns/"+encodeURIComponent(id)));
                          if(deleted.length===1){toast.success("Campaign deleted");onClose();}
                          else toast.error("Deletion could not be confirmed. Reopen the list to verify or retry.");
                        }finally{deleteLock.current=false;setDeleting(false);}
                      }}>Delete Campaign</button>}
                    </div>}
                  </div>}

                </div>
              </div>

              {/* Highlights Panel */}
              <div className="flex flex-wrap gap-12 pt-4 pb-4 border-t border-slate-100">
                <div className="flex flex-col min-w-[120px]">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Owner</span>
                  <span className="text-[13px] text-slate-800 font-semibold">{campData.user?.user_name || "—"}</span>
                </div>
                <div className="flex flex-col min-w-[120px]">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Contacts</span>
                  <span className="text-[13px] text-slate-800 font-semibold">{contactCount}</span>
                </div>
                <div className="flex flex-col min-w-[120px]">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Opportunities</span>
                  <span className="text-[13px] text-slate-800 font-semibold">{opportunityCount}</span>
                </div>
                <div className="flex flex-col min-w-[120px]">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Created</span>
                  <span className="text-[13px] text-slate-800 font-semibold">
                    {campData.campaign_created_at ? new Date(campData.campaign_created_at).toLocaleDateString() : "—"}
                  </span>
                </div>
              </div>
            </div>

            {/* Main Content Layout */}
            <div className="flex flex-col lg:flex-row gap-6">
              {/* Left Column - Details */}
              <div className="flex-1 space-y-4">
                <div className="bg-white rounded-lg shadow-sm border border-slate-200">
                  <div className="flex border-b border-slate-200 px-4 overflow-x-auto custom-scrollbar">
                    {[
                      { id: "Details", label: "Details" },
                      ...(canViewContacts?[{ id: "Contacts", label: `Contacts (${contactCount})` }]:[]),
                      ...(canViewOpportunities?[{ id: "Opportunities", label: `Opportunities (${opportunityCount})` }]:[]),
                      ...(canViewActivity?[{ id: "Activity", label: "Activity" }]:[]),
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-3 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${
                          activeTab === tab.id
                            ? "border-blue-600 text-blue-700"
                            : "border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {activeTab === "Details" && (
                    <div className="p-0">
                      <div className="border-b border-slate-200 last:border-0">
                        <button className="w-full px-4 py-3 flex items-center gap-2 bg-slate-50 hover:bg-slate-100 transition-colors group">
                          <span className="text-[9px] transform transition-transform group-hover:text-blue-600 text-slate-400">▼</span>
                          <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Campaign Information</span>
                        </button>
                        <div className="p-4 pt-6 px-6 pb-8">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-6">
                            <div className="flex flex-col">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Campaign Name</span>
                              <span className="text-[13px] font-semibold text-slate-700">{campData.campaign_name}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Owner</span>
                              <span className="text-[13px] text-slate-700">{campData.user?.user_name || "—"}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Contacts</span>
                              <span className="text-[13px] text-slate-700">{contactCount}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Opportunities</span>
                              <span className="text-[13px] text-slate-700">{opportunityCount}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Created</span>
                              <span className="text-[13px] text-slate-700">
                                {campData.campaign_created_at ? new Date(campData.campaign_created_at).toLocaleString("en-GB") : "—"}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  {activeTab === "Contacts" && canViewContacts && (
                    <div className="p-0">
                      {campData.contacts?.length > 0 ? (
                        <div className="divide-y divide-slate-200">
                          {campData.contacts.map((contact) => (
                            <div key={contact.contact_id} className="p-4 flex justify-between items-center">
                              <div>
                                <div className="font-semibold text-sm text-blue-600">
                                  {contact.contact_firstname} {contact.contact_lastname}
                                </div>
                                <div className="text-xs text-slate-500 mt-0.5">{contact.contact_professional_email || 'No email'}</div>
                              </div>
                              <div className="text-[10px] text-slate-400 uppercase tracking-wider">
                                {contact.contact_call_status?.replace(/_/g, ' ') || '—'}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center text-sm font-semibold text-slate-500">
                          {Array.isArray(campData.contacts)?"No contacts linked to this campaign.":"Contacts unavailable."}
                        </div>
                      )}
                    </div>
                  )}
                  {activeTab === "Opportunities" && canViewOpportunities && (
                    <div className="p-0">
                      {campData.opportunities?.length > 0 ? (
                        <div className="divide-y divide-slate-200">
                          {campData.opportunities.map((opportunity) => (
                            <div key={opportunity.opportunity_id} className="p-4 flex justify-between items-center">
                              <div>
                                <div className="font-semibold text-sm text-blue-600">{opportunity.opportunity_name}</div>
                                <div className="text-xs text-slate-500 mt-0.5">
                                  {opportunity.opportunity_stage?.replace(/_/g, ' ') || 'No stage'}
                                </div>
                              </div>
                              <div className="text-right text-xs font-medium text-slate-700">
                                {opportunity.opportunity_close_date
                                  ? new Date(opportunity.opportunity_close_date).toLocaleDateString()
                                  : 'No close date'}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center text-sm font-semibold text-slate-500">
                          {Array.isArray(campData.opportunities)?"No opportunities linked to this campaign.":"Opportunities unavailable."}
                        </div>
                      )}
                    </div>
                  )}
                  {activeTab === "Activity" && canViewActivity && <ActivityFeed entity="campaign" id={campaignId} />}
                </div>
              </div>

              {/* Right Column - Sidebar */}
              <div className="lg:w-[320px] flex-shrink-0 space-y-4">
                <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider bg-slate-50">
                    <Megaphone size={14} className="text-[#0066cc]" /> CAMPAIGN INFO
                  </div>
                  <div className="p-4 text-xs space-y-3 font-semibold">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Owner</span>
                      <span className="text-slate-800">{campData.user?.user_name || "—"}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Contacts</span>
                      <span className="text-slate-800">{contactCount}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Opportunities</span>
                      <span className="text-slate-800">{opportunityCount}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex justify-center items-center h-full text-slate-500 font-semibold">
            Campaign unavailable or not found.
          </div>
        )}
      </div>

      {addContactOpen && (
        <AddContactModal
          isOpen={addContactOpen}
          onClose={() => setAddContactOpen(false)}
          onSuccess={() => setAddContactOpen(false)}
          contactToEdit={null}
        />
      )}
    </div>
  );
};

export default CampaignDetailView;

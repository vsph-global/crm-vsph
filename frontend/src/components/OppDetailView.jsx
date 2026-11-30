import { useEffect, useState, useRef, useId } from "react";
import { api } from "../utils/api";
import toast from "react-hot-toast";
import { Users, Briefcase, MoreHorizontal } from "lucide-react";
import Button from "./ui/Button";
import AddContactModal from "./modals/AddContactModal";
import ActivityFeed from "./ActivityFeed";
import Breadcrumbs from "./ui/Breadcrumbs";
import { canDoAction } from "../utils/modules";
import {closeDateLabel,opportunityAmountLabel,opportunityCloseContext} from "./opportunity/opportunityListUtils.mjs";
import OpportunityRelation from "./opportunity/OpportunityRelation.jsx";

const STAGE_COLORS = {
  PITCH_DONE: "bg-vsph-core-blue text-white",
  FOLLOW_UP: "bg-vsph-light-blue text-vsph-navy",
  CONTRACT_OUT: "bg-amber-400 text-white",
  CLOSED_WON: "bg-emerald-500 text-white",
  CLOSED_LOST: "bg-rose-500 text-white",
  UNASSIGNED: "bg-slate-300 text-slate-600",
};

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
      toast.success("Opportunity deleted");onClose?.();
    }catch{
      toast.error("Deletion could not be confirmed. Refreshing opportunity.");
      setOppData(null);setFailure(false);setLoading(true);setRetry(value=>value+1);
    }finally{deleteLock.current=false;setDeleting(false);}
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

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-slate-50 font-sans animate-fade-in">
      <div className="flex-1 overflow-y-auto bg-slate-50">
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : oppData ? (
          <div className="w-full mx-auto p-4 md:p-6 space-y-4">
            {/* Header Section */}
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4 pb-0">
              <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
                <div>
                  <Breadcrumbs
                    items={[
                      { label: "Opportunities", path: "/v2/opportunities" },
                      { label: oppData.opportunity_name || "Opportunity", current: true },
                    ]}
                  />
                  <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3 tracking-tight">
                    {oppData.opportunity_name}
                  </h1>
                  <p className="text-[11px] font-semibold text-slate-500 mt-1 uppercase tracking-wider">
                    {oppData.opportunity_stage?.replace(/_/g, " ") || "—"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {canCreateContact && (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={deleting}
                      onClick={() => { setAddContactOpen(true); }}
                      className="gap-2 font-semibold bg-blue-600 hover:bg-blue-700"
                    >
                      <Users size={16} /> New Contact
                    </Button>
                  )}
                  {(canEdit||canDelete)&&<div ref={menuRoot} className="relative" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setMoreMenuOpen(false);}}>
                    <button ref={menuTrigger} type="button" className="cl-button" disabled={deleting} aria-label="Opportunity actions" aria-expanded={moreMenuOpen} aria-controls={moreMenuOpen?menuId:undefined} onClick={()=>setMoreMenuOpen(value=>!value)}><MoreHorizontal size={16} aria-hidden="true"/></button>
                    {moreMenuOpen&&<div id={menuId} role="group" aria-label="Opportunity actions" className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-50">
                      {canEdit&&<button data-detail-action type="button" className="w-full text-left px-4 py-3 text-sm hover:bg-slate-50" onClick={()=>{setMoreMenuOpen(false);onEdit?.(oppData);}}>Edit Opportunity</button>}
                      {canDelete&&<button data-detail-action type="button" className="w-full text-left px-4 py-3 text-sm text-rose-600 hover:bg-rose-50" onClick={remove}>Delete Opportunity</button>}
                    </div>}
                  </div>}

                </div>
              </div>

              {/* Highlights Panel */}
              <div className="flex flex-wrap gap-12 pt-4 pb-4 border-t border-slate-100">
                <div className="flex flex-col min-w-[120px]">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Close Date</span>
                  <span className="text-[13px] text-slate-800 font-semibold">
                    {closeDateLabel(oppData.opportunity_close_date)}
                  </span>{closeContext&&<span className="text-xs text-slate-600">{closeContext.label}</span>}
                </div>
                <div className="flex flex-col min-w-[120px]">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Owner</span>
                  <span className="text-[13px] text-slate-800 font-semibold">{oppData.opportunity_owner?.user_name || "—"}</span>
                </div>
                {canViewAccounts&&<div className="flex flex-col min-w-[120px]"><span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Account</span><OpportunityRelation record={oppData} kind="account"/></div>}
                <div className="flex flex-col min-w-[120px]"><span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Deal value</span><span className="text-[13px] text-slate-800 font-semibold">{opportunityAmountLabel(oppData.opportunity_value,oppData.opportunity_currency)}</span></div>
                <div className="flex flex-col min-w-[120px]">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Stage</span>
                  <span className={`text-[13px] font-semibold ${STAGE_COLORS[oppData.opportunity_stage] || "bg-slate-300 text-slate-600"}`}>
                    {oppData.opportunity_stage?.replace(/_/g, " ") || "—"}
                  </span>
                </div>
              </div>
            </div>

            {oppData.opportunity_next_step&&<div className="bg-white border border-slate-200 rounded-lg p-4"><h2 className="text-sm font-semibold text-slate-800">Next step</h2><p className="text-sm text-slate-700 break-words mt-1">{oppData.opportunity_next_step}</p></div>}
            {/* Main Content Layout */}
            <div className="flex flex-col lg:flex-row gap-6">
              {/* Left Column - Details */}
              <div className="flex-1 space-y-4">
                <div className="bg-white rounded-lg shadow-sm border border-slate-200">
                  <div className="flex border-b border-slate-200 px-4 overflow-x-auto custom-scrollbar">
                    {[
                      { id: "Details", label: "Details" },
                      ...(canViewContacts?[{ id: "Activity", label: "Activity" }]:[]),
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
                          <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Opportunity Information</span>
                        </button>
                        <div className="p-4 pt-6 px-6 pb-8">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-6">
                            <div className="flex flex-col">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Opportunity Name</span>
                              <span className="text-[13px] font-semibold text-slate-700">{oppData.opportunity_name}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Stage</span>
                              <span className={`text-[13px] font-semibold ${STAGE_COLORS[oppData.opportunity_stage] || "bg-slate-300 text-slate-600"}`}>
                                {oppData.opportunity_stage?.replace(/_/g, " ") || "—"}
                              </span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Close Date</span>
                              <span className="text-[13px] text-slate-700">
                                {closeDateLabel(oppData.opportunity_close_date)}
                              </span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Owner</span>
                              <span className="text-[13px] text-slate-700">{oppData.opportunity_owner?.user_name || "—"}</span>
                            </div>
                            {canViewAccounts&&<div className="flex flex-col"><span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Account</span><OpportunityRelation record={oppData} kind="account"/></div>}
                            {canViewContacts&&<div className="flex flex-col"><span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Contact</span><OpportunityRelation record={oppData} kind="contact"/></div>}
                            <div className="flex flex-col">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Created</span>
                              <span className="text-[13px] text-slate-700">
                                {oppData.opportunity_created_at ? new Date(oppData.opportunity_created_at).toLocaleString("en-GB") : "—"}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  {activeTab === "Activity" && canViewContacts && <ActivityFeed entity="opportunity" id={opportunityId} />}
                </div>
              </div>

              {/* Right Column - Sidebar */}
              <div className="lg:w-[320px] flex-shrink-0 space-y-4">
                <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider bg-slate-50">
                    <Briefcase size={14} className="text-[#0066cc]" /> RELATED
                  </div>
                  <div className="p-4 text-xs space-y-3 font-semibold">
                    {canViewAccounts&&<div className="flex items-center justify-between gap-2"><span className="text-slate-600">Account</span><OpportunityRelation record={oppData} kind="account"/></div>}
                    {canViewContacts&&<div className="flex items-center justify-between gap-2"><span className="text-slate-600">Contact</span><OpportunityRelation record={oppData} kind="contact"/></div>}
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Owner</span>
                      <span className="text-slate-800">{oppData.opportunity_owner?.user_name || "—"}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Stage</span>
                      <span className={`text-slate-800 ${STAGE_COLORS[oppData.opportunity_stage] || "bg-slate-300 text-slate-600"}`}>
                        {oppData.opportunity_stage?.replace(/_/g, " ") || "—"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex justify-center items-center h-full text-slate-500 font-semibold">
            {failure==="missing"?"Opportunity not found.":<div role="alert" className="flex flex-col items-center gap-3 py-12"><span>Unable to load opportunity.</span><button type="button" className="cl-button" onClick={()=>{setFailure(false);setLoading(true);setRetry(value=>value+1);}}>Retry</button></div>}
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

export default function OppDetailView(props){
  if(!props.isOpen)return null;
  return <OpportunityDetail key={props.opportunityId||"none"} {...props}/>;
}

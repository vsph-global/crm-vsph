import {useEffect,useRef,useState} from "react";
import {Loader2} from "lucide-react";
import Button from "../ui/Button";
import CreationSurface from "../ui/CreationSurface";
import {api} from "../../utils/api";
import {readSessionValue} from "../../utils/session.js";
import {campaignDraft,campaignNameError,campaignPayload} from "../campaign/campaignCreationUtils.js";
import toast from "react-hot-toast";

function CampaignForm({isOpen,onClose,onSuccess,campaignToEdit}){
  const [draft,setDraft]=useState(()=>campaignDraft(campaignToEdit,readSessionValue("vsph_user_id")||""));
  const initial=useRef(JSON.stringify(draft));
  const lock=useRef(false);
  const nameRef=useRef(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [nameError,setNameError]=useState("");
  const [users,setUsers]=useState([]);
  const [lookup,setLookup]=useState("loading");
  const [attempt,setAttempt]=useState(0);
  const initialOwnerName=campaignToEdit?campaignToEdit.user?.user_name||"Current owner":readSessionValue("vsph_user_name")||"Current user";
  useEffect(()=>{
    let active=true;
    api.get("/api/users?limit=100").then(result=>{
      if(!result.success||!Array.isArray(result.data))throw Error("Owner lookup unavailable");
      if(active){setUsers(result.data.filter(u=>u.user_id&&u.user_name));setLookup("ready");}
    }).catch(()=>{if(active)setLookup("error");});
    return ()=>{active=false;};
  },[attempt]);
  function close(){
    if(lock.current||busy)return;
    if(initial.current!==JSON.stringify(draft)&&!window.confirm("Discard unsaved campaign changes?"))return;
    onClose();
  }
  async function submit(event){
    event.preventDefault();
    if(lock.current||busy)return;
    const invalid=campaignNameError(draft.campaign_name);
    setNameError(invalid);setError("");
    if(invalid){nameRef.current?.focus();return;}
    lock.current=true;setBusy(true);
    try{
      const payload=campaignPayload(draft);
      const result=campaignToEdit?await api.put("/api/campaigns/"+campaignToEdit.campaign_id,payload):await api.post("/api/campaigns",payload);
      if(!result.success){setError(result.message||"Could not save campaign.");return;}
      toast.success(campaignToEdit?"Campaign updated!":"Campaign created!");
      onSuccess();onClose();
    }catch(err){setError(err.message||"Could not save campaign.");}
    finally{lock.current=false;setBusy(false);}
  }
  const selected=draft.campaign_user_fk;
  return <CreationSurface isOpen={isOpen} busy={busy} variant="instant" onClose={close}
    title={campaignToEdit?"Edit campaign":"New campaign"}
    footer={<><Button type="button" variant="secondary" disabled={busy} onClick={close}>Cancel</Button><Button type="submit" form="add-campaign-form" disabled={busy}>{busy?<><Loader2 size={16} className="animate-spin mr-2"/>Saving...</>:campaignToEdit?"Save campaign":"Create campaign"}</Button></>}>
    <form id="add-campaign-form" onSubmit={submit} noValidate>
      {error&&<div className="creation-account-error" role="alert">{error}</div>}
      <fieldset className="creation-quick-fields account-creation-fields" disabled={busy} inert={busy||undefined}>
        <div className="creation-field">
          <label htmlFor="campaign-name">Campaign name *</label>
          <input ref={nameRef} id="campaign-name" name="campaign_name" value={draft.campaign_name} maxLength={191} placeholder="e.g. Q3 Product Launch"
            data-creation-initial-focus="" aria-required="true" aria-invalid={Boolean(nameError)} aria-describedby={nameError?"campaign-name-error":undefined}
            onChange={e=>{setDraft(prev=>({...prev,campaign_name:e.target.value}));setNameError("");}}/>
          {nameError&&<p id="campaign-name-error" role="alert">{nameError}</p>}
        </div>
        <div className="creation-field">
          <label htmlFor="campaign-owner">Owner</label>
          <select id="campaign-owner" value={selected} disabled={lookup!=="ready"} onChange={e=>setDraft(prev=>({...prev,campaign_user_fk:e.target.value}))}>
            {!selected&&<option value="">Not assigned</option>}
            {selected&&!users.some(u=>u.user_id===selected)&&<option value={selected}>{initialOwnerName}</option>}
            {users.map(user=><option key={user.user_id} value={user.user_id}>{user.user_name}{users.filter(u=>u.user_name===user.user_name).length>1?" ("+user.user_id+")":""}</option>)}
          </select>
          {lookup==="loading"&&<span className="creation-help" role="status">Loading owners…</span>}
          {lookup==="error"&&<div className="creation-lookup-error"><span role="status">Owners unavailable. Current selection retained.</span><button type="button" onClick={()=>{setLookup("loading");setAttempt(a=>a+1);}}>Retry owners</button></div>}
        </div>
      </fieldset>
    </form>
  </CreationSurface>;
}
export default function AddCampaignModal(props){
  if(!props.isOpen)return null;
  return <CampaignForm key={props.campaignToEdit?.campaign_id||"new"} {...props}/>;
}

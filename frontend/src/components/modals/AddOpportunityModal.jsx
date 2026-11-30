import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import Button from "../ui/Button";
import CreationSurface from "../ui/CreationSurface";
import { api } from "../../utils/api";
import { readSessionValue } from "../../utils/session.js";
import { opportunityChoices, opportunityDraft, opportunityErrors, opportunityPayload, relationOptions } from "../opportunity/opportunityCreationUtils.js";
import toast from "react-hot-toast";

const lookups = [
  ["opportunity_owner_fk","/api/users",u=>({id:u.user_id,name:u.user_name})],
  ["opportunity_account_fk","/api/accounts?limit=100",a=>({id:a.account_id,name:a.account_name})],
  ["opportunity_contact_fk","/api/contacts?limit=100",c=>({id:c.contact_id,name:[c.contact_firstname,c.contact_lastname].filter(Boolean).join(" ")})],
  ["opportunity_project_id","/api/projects?limit=100",p=>({id:p.project_id,name:p.project_name||"Project ("+p.project_location+")"})],
  ["opportunity_campaign_id","/api/campaigns?limit=100",c=>({id:c.campaign_id,name:c.campaign_name})],
];
const sections=[["essentials","Deal essentials"],["commercial","Commercial details"],["relationships","Relationships"],["status","Status & engagement"],["logistics","Logistics"]];
const humanize=value=>String(value||"").replace(/_/g," ").toLowerCase().replace(/^./,c=>c.toUpperCase());

function OpportunityForm({isOpen,onClose,onSuccess,opportunityToEdit,defaultAccountId}){
  const actor=readSessionValue("vsph_user_id")||"";
  const [draft,setDraft]=useState(()=>opportunityDraft(opportunityToEdit,defaultAccountId,actor));
  const initial=useRef(JSON.stringify(draft));
  const lock=useRef(false);
  const [busy,setBusy]=useState(false);
  const [errors,setErrors]=useState({});
  const [error,setError]=useState("");
  const [relations,setRelations]=useState({});
  const [query,setQuery]=useState({});
  const [attempt,setAttempt]=useState(0);
  const [lookupStatus,setLookupStatus]=useState({});
  useEffect(()=>{
    let active=true;
    for(const [key,endpoint,map] of lookups){
      api.get(endpoint).then(response=>{
        if(!response.success||!Array.isArray(response.data))throw Error("Lookup failed");
        if(active){
          setRelations(prev=>({...prev,[key]:response.data.map(map).filter(r=>r.id&&r.name)}));
          setLookupStatus(prev=>({...prev,[key]:"ready"}));
        }
      }).catch(()=>{if(active)setLookupStatus(prev=>({...prev,[key]:"error"}));});
    }
    return ()=>{active=false;};
  },[attempt]);
  function change(name,value){
    setDraft(prev=>({...prev,[name]:value}));
    setErrors(prev=>({...prev,[name]:undefined}));
  }
  function close(){
    if(lock.current||busy)return;
    if(initial.current!==JSON.stringify(draft)&&!window.confirm("Discard unsaved opportunity changes?"))return;
    onClose();
  }
  function jump(id){
    const heading=document.getElementById("opportunity-section-"+id);
    heading?.focus({preventScroll:true});
    heading?.scrollIntoView({block:"start",behavior:"instant"});
  }
  async function submit(event){
    event.preventDefault();
    if(lock.current||busy)return;
    const validation=opportunityErrors(draft);
    setErrors(validation);setError("");
    if(Object.keys(validation).length){
      requestAnimationFrame(()=>document.getElementById("opp-field-"+Object.keys(validation)[0])?.focus());
      return;
    }
    lock.current=true;setBusy(true);
    try{
      const payload=opportunityPayload(draft,opportunityToEdit?JSON.parse(initial.current):null);
      if(opportunityToEdit&&!Object.keys(payload).length){onClose();return;}
      const response=opportunityToEdit?await api.put("/api/opportunities/"+opportunityToEdit.opportunity_id,payload):await api.post("/api/opportunities",payload);
      if(!response.success){setError(response.message||"Could not save opportunity.");return;}
      toast.success(opportunityToEdit?"Opportunity updated!":"Opportunity created!");
      onSuccess();onClose();
    }catch(err){setError(err.message||"Could not save opportunity.");}
    finally{lock.current=false;setBusy(false);}
  }
  const field=(name,label,type="text",extra={})=><div className="creation-field">
    <label htmlFor={"opp-field-"+name}>{label}</label>
    <input id={"opp-field-"+name} name={name} type={type} value={draft[name]} onChange={e=>change(name,e.target.value)}
      data-creation-initial-focus={name==="opportunity_name"?"":undefined}
      aria-required={["opportunity_name","opportunity_close_date"].includes(name)||undefined}
      aria-invalid={Boolean(errors[name])} aria-describedby={errors[name]?"opp-error-"+name:undefined} {...extra}/>
    {errors[name]&&<p role="alert" id={"opp-error-"+name}>{errors[name]}</p>}
  </div>;
  const choice=(name,label)=><div className="creation-field">
    <label htmlFor={"opp-field-"+name}>{label}</label>
    <select id={"opp-field-"+name} value={draft[name]} onChange={e=>change(name,e.target.value)}>
      <option value="">Not specified</option>
      {Array.from(new Set([...opportunityChoices[name],...(draft[name]?[draft[name]]:[])])).map(value=><option key={value} value={value}>{humanize(value)}</option>)}
    </select>
  </div>;
  const relation=(name,label)=>{
    const selected=draft[name],records=relations[name]||[],status=lookupStatus[name]||"loading";
    const fallback=name==="opportunity_owner_fk"?(opportunityToEdit?.opportunity_owner?.user_name||readSessionValue("vsph_user_name")||"Current owner"):name==="opportunity_account_fk"?opportunityToEdit?.opportunity_account?.account_name: name==="opportunity_contact_fk"?[opportunityToEdit?.opportunity_contact?.contact_firstname,opportunityToEdit?.opportunity_contact?.contact_lastname].filter(Boolean).join(" "):"";
    const options=relationOptions(records,selected,query[name]||"");
    return <div className="creation-field">
      <label htmlFor={"opp-search-"+name}>Find {label.toLowerCase().replace(" *","")}</label>
      <input id={"opp-search-"+name} type="search" value={query[name]||""} onChange={e=>setQuery(prev=>({...prev,[name]:e.target.value}))}/>
      <label htmlFor={"opp-field-"+name}>{label}</label>
      <select id={"opp-field-"+name} value={selected} onChange={e=>change(name,e.target.value)}
        aria-required={name==="opportunity_owner_fk"||undefined} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name]?"opp-error-"+name:undefined}>
        <option value="">Not specified</option>
        {options.map(record=><option key={record.id} value={record.id}>{record.name==="Current selection"&&record.id===selected&&fallback?fallback:record.name}{records.filter(r=>r.name===record.name).length>1?" ("+record.id+")":""}</option>)}
      </select>
      {status==="loading"&&<span role="status" className="creation-help">Loading options…</span>}
      {status==="error"&&<span className="creation-help">Options unavailable. Existing selection retained.</span>}
      {errors[name]&&<p id={"opp-error-"+name} role="alert">{errors[name]}</p>}
    </div>;
  };
  const group=(id,title,children)=><section className="creation-opportunity-group" aria-labelledby={"opportunity-section-"+id}>
    <h3 id={"opportunity-section-"+id} tabIndex={-1}>{title}</h3>{children}
  </section>;
  return <CreationSurface isOpen={isOpen} expanded onClose={close} busy={busy}
    title={opportunityToEdit?"Edit opportunity":"New opportunity"} headerActions={<p>Deal details · optional sections can be skipped</p>}
    footer={<><Button type="button" variant="secondary" disabled={busy} onClick={close}>Cancel</Button><Button type="submit" form="add-opp-form" disabled={busy}>{busy?<><Loader2 size={16} className="animate-spin mr-2"/>Saving...</>:opportunityToEdit?"Save opportunity":"Create opportunity"}</Button></>}>
    <form id="add-opp-form" onSubmit={submit} noValidate>
      {error&&<div role="alert" className="creation-account-error">{error}</div>}
      <fieldset disabled={busy} inert={busy||undefined} className="contents">
        <div className="creation-advanced-layout opportunity-creation-layout">
          <nav className="creation-section-nav" aria-label="Opportunity creation sections">
            <p className="creation-section-caption">Sections</p>
            {sections.map(([id,label])=><button type="button" key={id} onClick={()=>jump(id)}>{label}</button>)}
          </nav>
          <div className="creation-advanced-fields">
            {group("essentials","Deal essentials",<>
              {field("opportunity_name","Opportunity name *","text",{maxLength:191,placeholder:"e.g. Software implementation"})}
              <div className="creation-field-row">{field("opportunity_close_date","Close date *","date")}{choice("opportunity_stage","Stage")}</div>
              {relation("opportunity_owner_fk","Owner *")}
              {choice("opportunity_type","Type")}
            </>)}
            {group("commercial","Commercial details",<>
              <div className="creation-field-row">{field("opportunity_value","Deal value","text",{inputMode:"decimal"})}{field("opportunity_currency","Currency code","text",{maxLength:3,placeholder:"INR"})}</div>
              {field("opportunity_next_step","Next step","text",{maxLength:191})}
              {choice("opportunity_payment_status","Payment status")}
            </>)}
            {group("relationships","Relationships",<>
              {Object.values(lookupStatus).includes("error")&&<button type="button" className="account-copy-address" onClick={()=>{setLookupStatus({});setAttempt(a=>a+1);}}>Retry relationship lookups</button>}
              {relation("opportunity_account_fk","Linked account")}
              {relation("opportunity_contact_fk","Linked contact")}
              {relation("opportunity_project_id","Project")}
              {relation("opportunity_campaign_id","Campaign")}
              <p className="creation-help">Search loaded records (up to 100 per relationship). Server validates organization references.</p>
            </>)}
            {group("status","Status & engagement",<>
              {choice("opportunity_call_status","Call status")}{choice("opportunity_engagement_form","Engagement form")}
              {choice("opportunity_loss_reason","Loss reason")}{field("opportunity_pitched_at","Pitched at","date")}
            </>)}
            {group("logistics","Logistics",<>
              <div className="creation-field-row">{field("opportunity_pickup_date","Pickup date","date")}{field("opportunity_pickup_time","Pickup time","time")}</div>
              {field("opportunity_pickup_location","Pickup location","text",{maxLength:191})}
              <div className="creation-field-row">{field("opportunity_drop_date","Drop date","date")}{field("opportunity_drop_time","Drop time","time")}</div>
              {field("opportunity_drop_location","Drop location","text",{maxLength:191})}
            </>)}
          </div>
          <aside className="creation-overview" aria-label="Opportunity preview">
            <h3>Deal preview</h3><p className="creation-preview-name">{draft.opportunity_name.trim()||"New opportunity"}</p>
            <dl className="creation-preview-details"><div><dt>Value</dt><dd>{draft.opportunity_value===""?"Not entered":[draft.opportunity_currency.toUpperCase(),draft.opportunity_value].filter(Boolean).join(" ")}</dd></div>
              <div><dt>Stage</dt><dd>{humanize(draft.opportunity_stage)||"Not specified"}</dd></div><div><dt>Close date</dt><dd>{draft.opportunity_close_date||"Not entered"}</dd></div></dl>
            <p className="creation-help">Draft only · not saved yet</p>
          </aside>
        </div>
      </fieldset>
    </form>
  </CreationSurface>;
}
export default function AddOpportunityModal(props){
  if(!props.isOpen)return null;
  return <OpportunityForm key={props.opportunityToEdit?.opportunity_id||props.defaultAccountId||"new"} {...props}/>;
}

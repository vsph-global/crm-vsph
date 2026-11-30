import {useRef,useState} from "react";
import {Loader2} from "lucide-react";
import CreationSurface from "../ui/CreationSurface";
import Button from "../ui/Button";
import {tenantDraft,tenantErrors,tenantPayload,PLANS} from "./platformDraft.js";
import {readSessionValue} from "../../utils/session.js";
import {api} from "../../utils/api";
import toast from "react-hot-toast";
function TenantForm({record,onClose,onSaved}){
 const [initial]=useState(()=>tenantDraft(record)),[draft,setDraft]=useState(()=>tenantDraft(record));
 const [saving,setSaving]=useState(false),[error,setError]=useState(""),[errors,setErrors]=useState({});
 const lock=useRef(false);
 const dirty=Object.keys(initial).some(key=>initial[key]!==draft[key]);
 function close(){if(lock.current||saving)return;if(dirty&&!window.confirm("Discard unsaved organization changes?"))return;onClose();}
 function change(key,value){setDraft(prev=>({...prev,[key]:value}));setErrors(prev=>({...prev,[key]:undefined}));}
 async function submit(event){
  event.preventDefault();if(lock.current||readSessionValue("vsph_user_role")!=="SUPER_ADMIN")return;
  const validation=tenantErrors(draft);setErrors(validation);setError("");
  if(Object.keys(validation).length){document.getElementById("support-"+Object.keys(validation)[0])?.focus();return;}
  lock.current=true;setSaving(true);
  let saved;
  try{
   const payload=tenantPayload(draft,Boolean(record));
   const res=record?await api.put("/api/tenants/"+encodeURIComponent(record.tenant_id),payload):await api.post("/api/tenants",payload);
   if(!res.success)throw Error(res.message||"Could not save organization.");
   saved=res.data;
  }catch(err){setError(err.message||"Could not save organization.");lock.current=false;setSaving(false);return;}
  toast.success(record?"Organization updated":"Organization created");
  try{await onSaved?.(saved);}catch{toast.error("Organization saved, but refresh failed.");}finally{onClose(saved);lock.current=false;setSaving(false);}
 }
 const field=(key,label,placeholder)=><div className="creation-field"><label htmlFor={"support-"+key}>{label}</label><input id={"support-"+key} aria-required="true" aria-invalid={Boolean(errors[key])} aria-describedby={errors[key]?"support-error-"+key:undefined} data-creation-initial-focus={key==="tenant_name"?"":undefined} placeholder={placeholder} value={draft[key]} onChange={e=>change(key,key==="tenant_code"?e.target.value.toUpperCase():e.target.value)}/>{errors[key]&&<p role="alert" id={"support-error-"+key}>{errors[key]}</p>}</div>;
 return <CreationSurface isOpen busy={saving} title={record?"Edit organization":"Internal support: new organization"} onClose={close} headerActions={<p>Platform administration · internal support</p>}
 footer={<><Button type="button" variant="secondary" disabled={saving} onClick={close}>Cancel</Button><Button type="submit" form="platform-tenant-form" disabled={saving}>{saving?<><Loader2 size={16} className="animate-spin mr-2"/>Saving...</>:record?"Save changes":"Create organization"}</Button></>}>
 <form id="platform-tenant-form" noValidate onSubmit={submit}>
 {error&&<div role="alert" className="creation-account-error">{error}</div>}
 <fieldset disabled={saving} inert={saving||undefined} className="creation-quick-fields account-creation-fields">
 {field("tenant_name","Organization name *","e.g. Acme Industries")}{field("tenant_code","Organization code *","e.g. ACME001")}
 <div className="creation-field-row"><div className="creation-field"><label htmlFor="support-tenant_plan">Plan</label><select id="support-tenant_plan" value={draft.tenant_plan} onChange={e=>change("tenant_plan",e.target.value)}>{Array.from(new Set([...PLANS,draft.tenant_plan])).map(plan=><option key={plan} value={plan}>{plan}</option>)}</select></div>
 <div className="creation-field"><label htmlFor="support-tenant_status">Status</label><select id="support-tenant_status" disabled={!record} value={draft.tenant_status} onChange={e=>change("tenant_status",e.target.value)}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></div></div>
 <div className="creation-help">{record?"CRM entitlement is controlled separately by the central platform. Inactive status restricts CRM access.":"Internal support creation starts active and creates an active CRM entitlement. Commercial onboarding belongs at apps.vsph.in."}</div>
 </fieldset></form></CreationSurface>;
}
export default function TenantFormModal(props){
 if(!props.isOpen||readSessionValue("vsph_user_role")!=="SUPER_ADMIN")return null;
 return <TenantForm key={props.record?.tenant_id||"new"} {...props}/>;
}

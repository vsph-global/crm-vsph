import {useRef,useState} from "react";
import {Loader2} from "lucide-react";
import CreationSurface from "../ui/CreationSurface";
import Button from "../ui/Button";
import {api} from "../../utils/api";
import {readSessionValue} from "../../utils/session.js";
import {CLIENT_ROLES,DEPARTMENTS,userDraft,userTargetTenant,userErrors,userPayload} from "./platformDraft.js";
import toast from "react-hot-toast";

function UserForm({isOpen,onClose,onSaved,tenants=[],tenantId,userToEdit}){
 const [initial]=useState(()=>userDraft(userToEdit,tenantId));
 const [form,setForm]=useState(()=>userDraft(userToEdit,tenantId));
 const [saving,setSaving]=useState(false),[errors,setErrors]=useState({}),[error,setError]=useState("");
 const lock=useRef(false);
 const isOwner=Boolean(userToEdit?.user_is_tenant_owner);
 const fixedTenant=Boolean(tenantId||userToEdit),target=userTargetTenant(form,userToEdit,tenantId);
 const tenantLabel=tenants.find(t=>t.tenant_id===target)?.tenant_name||userToEdit?.tenant?.tenant_name||target;
 const dirty=Object.keys(initial).some(key=>initial[key]!==form[key]);
 function close(){if(lock.current||saving)return;if(dirty&&!window.confirm("Discard unsaved employee changes?"))return;onClose();}
 function change(key,value){setForm(prev=>({...prev,[key]:value}));setErrors(prev=>({...prev,[key]:undefined}));}
 async function submit(event){
  event.preventDefault();
  if(lock.current||readSessionValue("vsph_user_role")!=="SUPER_ADMIN")return;
  const validation=userErrors(form,userToEdit,tenantId);setErrors(validation);setError("");
  if(Object.keys(validation).length){document.getElementById("support-"+Object.keys(validation)[0])?.focus();return;}
  lock.current=true;setSaving(true);
  try{
   const url="/api/tenants/"+encodeURIComponent(target)+"/users";
   const payload=userPayload({...form,tenant_fk:target},Boolean(userToEdit));
   const res=userToEdit?await api.put(url+"/"+encodeURIComponent(userToEdit.user_id),payload):await api.post(url,payload);
   if(!res.success)throw Error(res.message||"Could not save employee.");
  }catch(err){setError(err.message||"Could not save employee.");lock.current=false;setSaving(false);return;}
  toast.success(userToEdit?"Employee updated":"Employee created");
  try{await onSaved?.();}catch{toast.error("Employee saved, but refresh failed.");}finally{onClose();lock.current=false;setSaving(false);}
 }
 const props=key=>({id:"support-"+key,name:key,value:form[key],onChange:e=>change(key,e.target.value),"aria-invalid":Boolean(errors[key]),"aria-describedby":errors[key]?"support-error-"+key:undefined});
 const fieldError=key=>errors[key]?<p role="alert" id={"support-error-"+key}>{errors[key]}</p>:null;
 const field=(key,label,type="text",extra={})=><div className="creation-field"><label htmlFor={"support-"+key}>{label}</label><input {...props(key)} type={type} {...extra}/>{fieldError(key)}</div>;
 const choice=(key,label,values)=><div className="creation-field"><label htmlFor={"support-"+key}>{label}</label><select {...props(key)} disabled={isOwner&&key==="user_role"&&form.user_role==="ADMIN"}>{values.map(value=><option key={value} value={value}>{value.replace(/_/g," ")}</option>)}</select>{fieldError(key)}</div>;
 return <CreationSurface isOpen={isOpen} expanded busy={saving} title={userToEdit?"Edit employee":"Create employee"} onClose={close} headerActions={<p>Platform administration · internal support</p>}
 footer={<><Button type="button" variant="secondary" disabled={saving} onClick={close}>Cancel</Button><Button type="submit" form="client-user-form" disabled={saving}>{saving?<><Loader2 size={16} className="animate-spin mr-2"/>Saving...</>:userToEdit?"Save changes":"Create employee"}</Button></>}>
 <form id="client-user-form" onSubmit={submit} noValidate>
 {error&&<div role="alert" className="creation-account-error">{error}</div>}
 <fieldset disabled={saving} inert={saving||undefined} className="team-creation-layout">
  <div className="team-creation-main">
   <div className="creation-field"><label htmlFor="support-tenant_fk">Organization *</label>
   {fixedTenant?<input id="support-tenant_fk" value={tenantLabel} readOnly aria-readonly="true"/>:<select {...props("tenant_fk")} data-creation-initial-focus="" aria-required="true"><option value="">Select an organization</option>{tenants.map(t=><option key={t.tenant_id} value={t.tenant_id}>{t.tenant_name}</option>)}</select>}{fieldError("tenant_fk")}</div>
   {field("user_name","Full name *","text",{placeholder:"e.g. Priya Sharma","aria-required":true,...(fixedTenant?{"data-creation-initial-focus":""}:{})})}
   {field("user_email","Email address *","email",{"aria-required":true,placeholder:"name@company.com"})}
   {field("user_password",userToEdit?"Password (leave blank to keep)":"Password *","password",{autoComplete:"new-password","aria-required":!userToEdit,placeholder:userToEdit?"Unchanged":"Set a login password"})}
   <div className="creation-field-row">{choice("user_role","Role",isOwner?Array.from(new Set([form.user_role,"ADMIN"])):CLIENT_ROLES)}{choice("user_department","Department",Array.from(new Set([...DEPARTMENTS,form.user_department])))}</div>
   <div className="creation-field"><label htmlFor="support-user_status">Status</label><select id="support-user_status" disabled={isOwner&&form.user_status} value={String(form.user_status)} onChange={e=>change("user_status",e.target.value==="true")}><option value="true">Active</option><option value="false">Inactive</option></select></div>
  </div>
  <aside className="team-permission-review" aria-label="Support review"><h3>Review employee</h3><p>{tenantLabel||"No organization selected"}</p><p>{form.user_role} · {form.user_status?"Active":"Inactive"}</p>
  {form.user_role==="ADMIN"&&<p>Administrators have full CRM access. The first administrator may become the organization owner.</p>}
  {userToEdit?<p>The organization cannot be changed here. A blank password preserves the existing password.</p>:<p>Direct account creation sets a password. The notification never includes it; provide access through an approved secure channel. Prefer the normal invitation workflow for onboarding.</p>}
  {isOwner&&<p>The organization owner must remain an active administrator.</p>}
  <p>Commercial onboarding belongs at apps.vsph.in. This form is for internal support only.</p></aside>
 </fieldset></form></CreationSurface>;
}
export default function UserFormModal(props){
 if(!props.isOpen||readSessionValue("vsph_user_role")!=="SUPER_ADMIN")return null;
 return <UserForm key={props.userToEdit?.user_id||props.tenantId||"new"} {...props}/>;
}

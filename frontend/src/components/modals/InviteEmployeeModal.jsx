import {useLayoutEffect,useRef,useState} from "react";
import {Check,Copy,Loader2} from "lucide-react";
import CreationSurface from "../ui/CreationSurface";
import Button from "../ui/Button";
import TeamGrantEditor from "../team/TeamGrantEditor";
import PermissionReview from "../team/PermissionReview";
import {inviteRoles,allGrants,grantPayload,equalGrants} from "../team/accessDraft.js";
import {currentOrgRole,userRoleLabel} from "../../utils/modules";
import {api} from "../../utils/api";
import toast from "react-hot-toast";
const empty={name:"",email:"",role:"USER",department:"SALES"};
const departments=["SALES","MARKETING","FINANCE","IT","HUMAN_RESOURCES"];
function InviteForm({isOpen,onClose,onSaved}){
 const roles=inviteRoles(currentOrgRole());
 const [form,setForm]=useState(empty),[grants,setGrants]=useState(allGrants),[saving,setSaving]=useState(false),[error,setError]=useState(""),[receipt,setReceipt]=useState(null),[copied,setCopied]=useState(false);
 const lock=useRef(false),receiptHeading=useRef(null);
 const dirty=Object.keys(empty).some(key=>form[key]!==empty[key])||!equalGrants(grants,allGrants());
 useLayoutEffect(()=>{if(receipt)receiptHeading.current?.focus();},[receipt]);
 function close(){if(lock.current||saving)return;if(!receipt&&dirty&&!window.confirm("Discard unsaved invitation changes?"))return;onClose();}
 function change(e){setForm(prev=>({...prev,[e.target.name]:e.target.value}));}
 async function submit(e){
  e.preventDefault();if(lock.current||receipt||!inviteRoles(currentOrgRole()).includes(form.role))return;
  if(!form.email.trim()){setError("Enter a work email.");document.getElementById("invite-email")?.focus();return;}
  lock.current=true;setSaving(true);setError("");
  try{
   const res=await api.post("/api/organization/employees/invite",{...form,...grantPayload(grants)});
   if(!res.success)throw Error(res.message||"Could not create the invitation.");
   const warnings=Array.isArray(res.warnings)?res.warnings:[];
   if(res.data?.devInvitationUrl||warnings.length)setReceipt({link:res.data?.devInvitationUrl||"",warnings});
   else{toast.success("Invitation created");onClose();}
   onSaved?.();
  }catch(err){setError(err.message||"Could not create the invitation.");}
  finally{lock.current=false;setSaving(false);}
 }
 async function copy(){try{await navigator.clipboard.writeText(receipt.link);setCopied(true);setError("");}catch{setError("Could not copy the link. Select and copy it manually.");}}
 return <CreationSurface isOpen={isOpen} expanded variant="team" busy={saving} onClose={close} title="Invite employee" headerActions={<p>Set up an account and review the access you are granting.</p>}
 footer={<><Button type="button" variant="secondary" disabled={saving} onClick={close}>{receipt?"Close":"Cancel"}</Button>{!receipt&&<Button type="submit" form="invite-employee-form" disabled={saving}>{saving?<><Loader2 size={16} className="animate-spin mr-2" aria-hidden="true"/>Sending...</>:"Send invitation"}</Button>}</>}>
 {receipt?<div className="team-invite-receipt">
   <h3 tabIndex={-1} ref={receiptHeading}>Invitation created.</h3>
   <p className="creation-help">Account: {form.email}</p>
   {receipt.warnings.length>0&&<div role="alert" className="team-receipt-warning"><strong>Email delivery could not be confirmed.</strong>{receipt.warnings.map((warning,index)=><p key={index}>{warning}</p>)}<p>Review the invitation in Members to resend when appropriate.</p></div>}
   {receipt.link&&<><p className="creation-help">Development only: share this single-use link. No password is set by the administrator.</p><div className="flex flex-wrap gap-2 items-start min-w-0"><code className="break-all flex-1 min-w-0 text-xs">{receipt.link}</code><Button type="button" variant="ghost" onClick={copy} aria-label="Copy link">{copied?<Check size={16} aria-hidden="true"/>:<Copy size={16} aria-hidden="true"/>} {copied?"Copied":"Copy link"}</Button></div><p role="status">{copied?"Link copied":""}</p></>}
   {error&&<p role="alert" className="team-receipt-error">{error}</p>}
 </div>:<form id="invite-employee-form" onSubmit={submit}>
 {error&&<div role="alert" className="team-dialog-error">{error}</div>}
 <fieldset disabled={saving} inert={saving||undefined} className="team-creation-layout">
  <div className="team-creation-main">
   <section className="team-form-identity" aria-label="Employee identity">
    <h3 className="team-form-section-heading">Employee details</h3>
    <div className="creation-field"><label htmlFor="invite-name">Full name</label><input id="invite-name" name="name" data-creation-initial-focus="" value={form.name} onChange={change} placeholder="e.g. Priya Sharma" autoComplete="off"/></div>
    <div className="creation-field"><label htmlFor="invite-email">Work email *</label><input id="invite-email" name="email" type="email" required value={form.email} onChange={change} placeholder="name@company.com" autoComplete="off"/></div>
    <div className="creation-field-row">
    <div className="creation-field"><label htmlFor="invite-role">CRM role</label><select id="invite-role" name="role" value={form.role} onChange={change}>{roles.map(role=><option key={role} value={role}>{userRoleLabel(role)}</option>)}</select></div>
    <div className="creation-field"><label htmlFor="invite-department">Department</label><select id="invite-department" name="department" value={form.department} onChange={change}>{departments.map(d=><option key={d} value={d}>{d.replace(/_/g," ")}</option>)}</select></div></div>
    <p className="creation-help">The employee receives a single-use invitation to set their own password.</p>
   </section>
   <TeamGrantEditor grants={grants} onChange={setGrants} disabled={saving}/>
  </div>
  <PermissionReview grants={grants} role={form.role}/>
 </fieldset></form>}
 </CreationSurface>;
}
export default function InviteEmployeeModal({isOpen=true,...props}){
 if(!isOpen||!inviteRoles(currentOrgRole()).length)return null;
 return <InviteForm isOpen={isOpen} {...props}/>;
}

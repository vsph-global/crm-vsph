import {useRef,useState} from "react";
import {Loader2} from "lucide-react";
import CreationSurface from "../ui/CreationSurface";
import Button from "../ui/Button";
import ModulePicker from "../ModulePicker";
import PermissionReview from "../team/PermissionReview";
import {employeeGrants,grantPayload,equalGrants,mayManageEmployee} from "../team/accessDraft.js";
import {currentOrgRole} from "../../utils/modules";
import {api} from "../../utils/api";
import toast from "react-hot-toast";
function AccessForm({isOpen,onClose,employee,onSaved}){
 const [initial]=useState(()=>employeeGrants(employee));
 const [grants,setGrants]=useState(()=>employeeGrants(employee));
 const [saving,setSaving]=useState(false),[error,setError]=useState("");
 const lock=useRef(false);
 const dirty=!equalGrants(grants,initial);
 function close(){if(lock.current||saving)return;if(dirty&&!window.confirm("Discard unsaved access changes?"))return;onClose();}
 async function save(e){
  e.preventDefault();if(lock.current||!dirty||!mayManageEmployee(currentOrgRole(),employee))return;
  lock.current=true;setSaving(true);setError("");
  try{
   const res=await api.patch("/api/organization/employees/"+employee.user_id,grantPayload(grants));
   if(!res.success)throw Error(res.message||"Could not update access");
   onSaved?.(res.data);
   toast.success("Module access updated");onClose();
  }catch(err){setError(err.message||"Could not update access");}
  finally{lock.current=false;setSaving(false);}
 }
 return <CreationSurface isOpen={isOpen} expanded busy={saving} onClose={close} title={"Module access · "+employee.user_name} headerActions={<p>{employee.user_email}</p>}
 footer={<><Button type="button" variant="secondary" disabled={saving} onClick={close}>Cancel</Button><Button type="submit" form="employee-access-form" disabled={saving||!dirty}>{saving?<><Loader2 size={16} className="animate-spin mr-2"/>Saving...</>:"Save access"}</Button></>}>
 <form id="employee-access-form" onSubmit={save}>
 {error&&<div role="alert" className="creation-account-error">{error}</div>}
 <fieldset className="team-creation-layout" disabled={saving} inert={saving||undefined}>
 <div className="team-creation-main"><h3 className="text-sm font-semibold text-vsph-navy">Module grants</h3><ModulePicker value={grants} onChange={setGrants} disabled={saving}/><p className="creation-help">Employees need View and Edit on Tasks to update their own progress.</p></div>
 <PermissionReview grants={grants} role={employee.user_role}/>
 </fieldset></form></CreationSurface>;
}
export default function EmployeeAccessModal(props){
 if(!props.isOpen||!mayManageEmployee(currentOrgRole(),props.employee))return null;
 return <AccessForm key={props.employee.user_id} {...props}/>;
}

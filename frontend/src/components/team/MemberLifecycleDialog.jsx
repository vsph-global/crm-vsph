import {useRef,useState} from 'react';
import {Loader2} from 'lucide-react';
import CreationSurface from '../ui/CreationSurface';
import Button from '../ui/Button';
import {userRoleLabel} from '../../utils/modules';
import {lifecyclePatch} from './memberLifecycle.js';

export default function MemberLifecycleDialog({employee,kind,options,onSubmit,onClose}){
 const [role,setRole]=useState(employee.user_role),[saving,setSaving]=useState(false),[error,setError]=useState('');
 const lock=useRef(false);
 const name=employee.user_name||employee.user_email;
 const isRole=kind==='role',deactivate=kind==='deactivate';
 const action=isRole?'Change role':deactivate?'Deactivate employee':'Activate employee';
 const patch=lifecyclePatch(options,employee,kind,role);
 const revokes=Boolean(employee.pendingInvitation)&&(deactivate||isRole&&role!==employee.user_role);
 function close(){if(!lock.current)onClose();}
 async function submit(event){
  event.preventDefault();if(lock.current||!patch)return;
  lock.current=true;setSaving(true);setError('');
  try{await onSubmit(kind,role);onClose();}
  catch(err){setError(err.message||'Could not update employee.');}
  finally{lock.current=false;setSaving(false);}
 }
 return <CreationSurface isOpen variant="instant" title={action} busy={saving} onClose={close} headerActions={<p className="team-dialog-identity">{name} · {employee.user_email}</p>}
  footer={<><Button type="button" variant="secondary" disabled={saving} onClick={close} data-creation-initial-focus="">Cancel</Button><Button type="submit" variant={deactivate?'danger':'primary'} form="team-lifecycle-form" disabled={saving||!patch}>{saving&&<Loader2 size={16} className="animate-spin mr-2" aria-hidden="true"/>}{saving?'Saving…':isRole?'Save role':deactivate?'Deactivate':'Activate'}</Button></>}>
  <form id="team-lifecycle-form" className="team-lifecycle-form" onSubmit={submit}>
   {isRole?<><p>Choose a new CRM role for <strong>{name}</strong>. The current role is {userRoleLabel(employee.user_role)}.</p><div className="creation-field"><label htmlFor="team-lifecycle-role">New role</label><select id="team-lifecycle-role" value={role} disabled={saving} onChange={e=>setRole(e.target.value)}>{options.roles.map(value=><option key={value} value={value}>{userRoleLabel(value)}</option>)}</select></div></>:<p>{deactivate?<>Deactivate <strong>{name}</strong>? This prevents the employee from signing in to the CRM.</>:<>Activate <strong>{name}</strong>? This enables the account under its existing access rules.</>}</p>}
   {revokes&&<p className="team-operation-warning">The existing pending invitation will be revoked. A new invitation may be required.</p>}
   {error&&<p role="alert" className="team-operation-error">{error}</p>}
  </form>
 </CreationSurface>;
}

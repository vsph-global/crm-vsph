import {inviteRoles,mayManageEmployee} from './accessDraft.js';
// UI policy only; authenticated server authorization remains authoritative.
export function memberLifecycleOptions(actorRole,actorId,employee){
 const manageable=mayManageEmployee(actorRole,employee);
 const other=manageable&&employee.user_id!==actorId;
 return {roles:other?inviteRoles(actorRole):[],status:other?(employee.user_status?'deactivate':'activate'):null,resend:Boolean(manageable&&employee.pendingInvitation)};
}
export function lifecyclePatch(options,employee,kind,role){
 if(kind==='role'&&options.roles.includes(role)&&role!==employee.user_role)return {user_role:role};
 if(kind==='activate'&&options.status==='activate')return {user_status:true};
 if(kind==='deactivate'&&options.status==='deactivate')return {user_status:false};
 return null;
}
export function mergeLifecycleResult(employee,updated,patch){
 const revokes=patch.user_status===false||(patch.user_role!==undefined&&patch.user_role!==employee.user_role);
 return {...employee,...updated,pendingInvitation:revokes?null:employee.pendingInvitation};
}

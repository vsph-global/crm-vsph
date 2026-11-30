import { isClientRole } from "./onboarding.logic.js";

export const clientUserSelect = {
  user_id:true,user_name:true,user_email:true,user_role:true,user_department:true,
  user_status:true,user_is_tenant_owner:true,tenant_fk:true,user_created_at:true,
  user_updated_at:true,user_module_access:true,
};

export function protectedEmployeeError(target,patch={},deleting=false){
  if(target.user_role==="SUPER_ADMIN")return "Platform accounts cannot be managed as client employees.";
  if(target.user_is_tenant_owner&&(deleting||(patch.user_role!==undefined&&patch.user_role!=="ADMIN")||(patch.user_status!==undefined&&patch.user_status!==true)))return "The organization owner must remain an active administrator.";
  return null;
}

export function invitationTargetError(existing,tenantFk,role,{requireMatchingRole=false,allowPendingOwner=false}={}){
  if(!isClientRole(role))return "Invalid client role.";
  if(!existing)return null;
  if(existing.user_deleted_at||existing.user_role==="SUPER_ADMIN"||(existing.tenant_fk&&existing.tenant_fk!==tenantFk))return "This email cannot be invited.";
  if(existing.user_password)return "This account already has credentials. Use the authorized account recovery process.";
  if(existing.user_is_tenant_owner&&(!allowPendingOwner||role!=="ADMIN"))return "The organization owner cannot be re-invited through employee management.";
  if(requireMatchingRole&&existing.user_role!==role)return "The invitation role no longer matches the account.";
  return null;
}

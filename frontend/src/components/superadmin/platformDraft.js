export const CLIENT_ROLES=["ADMIN","SALES","DATA","PRODUCTION","SPONSORSHIP","OPERATION","USER"];
export const DEPARTMENTS=["SALES","MARKETING","FINANCE","IT","HUMAN_RESOURCES"];
export const PLANS=["STARTER","PROFESSIONAL","ENTERPRISE"];
export const tenantDraft=record=>({tenant_name:record?.tenant_name??"",tenant_code:record?.tenant_code??"",tenant_plan:record?.tenant_plan||"STARTER",tenant_status:record?.tenant_status||"ACTIVE"});
export function tenantPayload(draft,editing){
 const {tenant_status,...fields}=draft;
 return editing?{...fields,tenant_status}:fields;
}
export function userDraft(record,tenantId){
 return {user_name:record?.user_name??"",user_email:record?.user_email??"",user_password:"",user_role:record?.user_role||"ADMIN",user_department:record?.user_department||"SALES",user_status:record?.user_status??true,tenant_fk:record?.tenant_fk||tenantId||""};
}
export function userTargetTenant(draft,record,tenantId){
 return record?record.tenant_fk||"":tenantId||draft.tenant_fk;
}
export function userPayload(draft,editing){
 const {tenant_fk,user_password,...fields}=draft;
 return {...fields,...(!editing||user_password?{user_password}:{}),tenant_fk};
}
export function userErrors(draft,record,tenantId){
 const errors={};
 if(!userTargetTenant(draft,record,tenantId)||(record&&tenantId&&record.tenant_fk!==tenantId))errors.tenant_fk="Select a valid organization.";
 if(!draft.user_name.trim())errors.user_name="Enter a full name.";
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.user_email.trim()))errors.user_email="Enter a valid email address.";
 if(!record&&!draft.user_password)errors.user_password="Enter a password.";
 else if(draft.user_password&&draft.user_password.length<8)errors.user_password="Password must be at least 8 characters long.";
 if(record?.user_is_tenant_owner&&(draft.user_role!=="ADMIN"||draft.user_status!==true))errors.user_role="The organization owner must remain an active administrator.";
 if(!CLIENT_ROLES.includes(draft.user_role))errors.user_role="Select a client role.";
 return errors;
}
export const tenantErrors=draft=>Object.fromEntries([["tenant_name","Enter an organization name."],["tenant_code","Enter an organization code."]].filter(([key])=>!draft[key].trim()));

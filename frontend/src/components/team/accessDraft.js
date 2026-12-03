import {CRM_MODULES,MODULE_ACTIONS} from "../../utils/modules.js";
export const EMPLOYEE_ROLES=["USER","SALES","DATA","PRODUCTION","SPONSORSHIP","OPERATION"];
export const inviteRoles=role=>role==="ORG_SUPER_ADMIN"?["ADMIN",...EMPLOYEE_ROLES]:role==="ORG_ADMIN"?EMPLOYEE_ROLES:[];
export const allGrants=()=>Object.fromEntries(CRM_MODULES.map(m=>[m.code,MODULE_ACTIONS.map(a=>a.code)]));
export function employeeGrants(employee){
  if(employee?.modules===null)return allGrants();
  return Object.fromEntries((employee?.modules||[]).map(code=>[code,[...(employee?.moduleActions?.[code]||MODULE_ACTIONS.map(a=>a.code))]]));
}
export function mayManageEmployee(role,employee){
  return !!employee&&!employee.user_is_tenant_owner&&employee.user_role!=="SUPER_ADMIN"&&(role==="ORG_SUPER_ADMIN"||role==="ORG_ADMIN"&&employee.user_role!=="ADMIN");
}
export const grantPayload=grants=>({modules:Object.keys(grants),permissions:grants});
export function grantSummary(grants){
  return {modules:Object.keys(grants).length,actions:Object.values(grants).reduce((n,actions)=>n+actions.length,0)};
}
export function equalGrants(a,b){
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(key=>Array.isArray(b[key])&&a[key].length===b[key].length&&a[key].every(action=>b[key].includes(action)));
}

// Describes stored selections, not server authorization. Admin roles bypass
// module/action restrictions; explicit empty action arrays are still grants.
export function describeGrantDraft(grants,role){
 const count=grantSummary(grants);
 const full=equalGrants(grants,allGrants());
 return {...count,mode:full?'full':count.modules===0?'dashboard':'custom',admin:role==='ADMIN'};
}

import {grantSummary} from "./accessDraft.js";
import {CRM_MODULES,userRoleLabel} from "../../utils/modules.js";
export default function PermissionReview({grants,role}){
 const count=grantSummary(grants);
 return <aside className="team-permission-review" aria-label="Permission review">
   <h3>Review access</h3>
   <p className="text-sm font-medium text-vsph-navy">{userRoleLabel(role)}</p>
   <p>{role==="ADMIN"?"Administrators have full effective CRM access. Module selections are stored but do not restrict an administrator.":count.modules+" of 6 modules · "+count.actions+" action grants"}</p>
   <dl>{CRM_MODULES.filter(m=>Object.hasOwn(grants,m.code)).map(m=><div key={m.code}><dt>{m.label}</dt><dd>{grants[m.code].join(", ")||"No actions"}</dd></div>)}</dl>
   {!count.modules&&<p>Dashboard only (for employee roles).</p>}
   <p>Dashboard is always available. Server-side authorization remains authoritative.</p>
 </aside>;
}

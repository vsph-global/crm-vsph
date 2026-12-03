import {describeGrantDraft} from "./accessDraft.js";
import {CRM_MODULES,MODULE_ACTIONS,userRoleLabel} from "../../utils/modules.js";
export default function PermissionReview({grants,role}){
 const review=describeGrantDraft(grants,role);
 const total=CRM_MODULES.length*MODULE_ACTIONS.length;
 return <aside className="team-permission-review" aria-label="Permission review">
   <div className="team-review-heading"><h3>Review access</h3><p>Changes take effect when saved.</p></div>
   <p className="team-review-role">{userRoleLabel(role)}</p>
   {review.admin&&<p className="team-review-note">Administrators have full effective CRM access. Module selections are stored but do not restrict an administrator.</p>}
   <div className="team-review-summary" role="status" aria-atomic="true">
     <strong>{review.admin?'Stored selections':review.mode==='full'?'Full module access':review.mode==='dashboard'?'Dashboard only':'Custom module access'}</strong>
     <span>{review.modules} of {CRM_MODULES.length} modules · {review.actions} of {total} action grants</span>
   </div>
   <dl>{CRM_MODULES.filter(m=>Object.hasOwn(grants,m.code)).map(m=><div key={m.code}><dt>{m.label}</dt><dd>{grants[m.code].length?MODULE_ACTIONS.filter(a=>grants[m.code].includes(a.code)).map(a=>a.label).join(", "):"No actions"}</dd></div>)}</dl>
   {!review.modules&&<p>{review.admin?'No module selections stored.':'No additional modules are granted.'}</p>}
   <p>Dashboard is always available. Server-side authorization remains authoritative.</p>
 </aside>;
}

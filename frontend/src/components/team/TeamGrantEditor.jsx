import ModulePicker from "../ModulePicker";
import {allGrants,equalGrants} from "./accessDraft.js";
export default function TeamGrantEditor({grants,onChange,disabled,heading="Module access"}){
 const full=equalGrants(grants,allGrants()),empty=Object.keys(grants).length===0;
 return <section className="team-grant-editor" aria-label={heading}>
   <div className="team-grant-heading"><div><h3>{heading}</h3><p>Choose modules, then the actions allowed within each.</p></div>
     <div className="team-grant-presets" role="group" aria-label="Permission presets">
       <button type="button" aria-pressed={full} disabled={disabled} onClick={()=>onChange(allGrants())}>All modules</button>
       <button type="button" aria-pressed={empty} disabled={disabled} onClick={()=>onChange({})}>Dashboard only</button>
     </div>
   </div>
   <ModulePicker variant="team" value={grants} onChange={onChange} disabled={disabled}/>
   <p className="creation-help">Turning a module off removes all its action grants. Employees need View and Edit on Tasks to update their own progress.</p>
 </section>;
}

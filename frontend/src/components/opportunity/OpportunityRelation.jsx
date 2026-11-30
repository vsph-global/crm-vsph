import {Link} from "react-router-dom";
import {opportunityContactName} from "./opportunityListUtils.mjs";

// No navigation or label fallback to raw foreign keys.
export default function OpportunityRelation({record,kind}){
  const account=kind==="account";
  const id=account?record.opportunity_account_fk:record.opportunity_contact_fk;
  const label=account?record.opportunity_account?.account_name:opportunityContactName(record.opportunity_contact);
  if(!id||!label)return <span className="cl-muted">Not linked</span>;
  return <Link className="cl-link cl-truncate ol-relation-link" title={label} to={account?"/v2/accounts?account_id="+encodeURIComponent(id):"/v2/contacts?contact_id="+encodeURIComponent(id)}>{label}</Link>;
}

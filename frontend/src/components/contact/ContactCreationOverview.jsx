import { UserRound, Check, ChevronRight } from "lucide-react";
import { contactDraftSummary } from "./contactCreationUtils.js";

const sections = [
  ["basic","Basic information"],
  ["contact","Contact details"],
  ["relations","Relationships"],
  ["status","Status & segmentation"],
  ["logistics","Location & logistics"],
  ["billing","Billing address"],
  ["shipping","Shipping address"],
];

export function ContactCreationNavigation() {
  function goTo(id) {
    const heading = document.getElementById("creation-section-"+id);
    if (!heading) return;
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:"start",behavior:"instant"});
  }
  return <nav className="creation-section-nav" aria-label="Contact creation sections">
    <p className="creation-section-caption">Sections</p>
    {sections.map(([id,label])=><button key={id} type="button" onClick={()=>goTo(id)}>{label}<ChevronRight size={14} aria-hidden="true"/></button>)}
    <p className="creation-nav-hint">Only first and last name are required. Other details can be added later.</p>
  </nav>;
}

export function ContactCreationOverview({draft,accounts}) {
  const summary = contactDraftSummary(draft,accounts);
  const initials = [draft.contact_firstname,draft.contact_lastname].map(name=>name?.trim()?.[0]||"").join("").toUpperCase();
  return <aside className="creation-overview" aria-label="Contact preview">
    <h3>Contact preview</h3>
    <div className="creation-preview-avatar" aria-hidden="true">{initials||<UserRound size={24}/>}</div>
    <p className="creation-preview-name">{summary.name||"New contact"}</p>
    {summary.designation&&<p className="creation-preview-secondary">{summary.designation}</p>}
    <dl className="creation-preview-details">
      <div><dt>Company</dt><dd>{summary.account||"Not linked"}</dd></div>
      <div><dt>Email</dt><dd>{summary.email||"Not entered"}</dd></div>
      <div><dt>Phone</dt><dd>{summary.phone||"Not entered"}</dd></div>
    </dl>
    <div className="creation-completion">
      <p>{summary.requiredCount===2&&<Check size={14} aria-hidden="true"/>}{summary.requiredCount} of 2 required names entered</p>
      <progress max={2} value={summary.requiredCount} aria-label="Required names entered"/>
      <span>Draft only · not saved yet</span>
    </div>
  </aside>;
}

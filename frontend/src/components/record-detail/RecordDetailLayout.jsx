import { useId, useState } from "react";
import { ArrowLeft, ChevronDown, ChevronRight } from "lucide-react";
import "./recordDetail.css";

export function RecordHeader({ module, title, subtitle, onBack, actions, children }) {
  return <header className="crm-record-header">
    <nav className="crm-record-crumb" aria-label="Record breadcrumb">
      <button type="button" aria-label={`Back to ${module.toLowerCase()}`} onClick={onBack}><ArrowLeft size={16} aria-hidden="true"/> {module}</button>
      {title && <><ChevronRight size={14} aria-hidden="true"/><span aria-current="page">{title}</span></>}
    </nav>
    {title && <div className="crm-record-identity">
      <div className="crm-record-name"><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>
      {actions && <div className="crm-record-actions">{actions}</div>}
    </div>}
    {children}
  </header>;
}

export function RecordHighlights({ children }) {
  return <dl className="crm-record-highlights">{children}</dl>;
}

export function RecordField({ label, children }) {
  return <div className="crm-record-field"><dt>{label}</dt><dd>{children ?? "Not set"}</dd></div>;
}

export function RecordLayout({ header, sidebar, children }) {
  return <div className="crm-record-workspace">{header}<div className="crm-record-body"><div className="crm-record-primary">{children}</div>{sidebar&&<aside className="crm-record-context" aria-label="Record context">{sidebar}</aside>}</div></div>;
}

export function RecordTabs({ label, options, value, onChange }) {
  return <div className="crm-record-tabs" role="group" aria-label={label} onKeyDown={event=>{
    if(!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
    const buttons=Array.from(event.currentTarget.querySelectorAll("button"));
    const index=buttons.indexOf(event.target);
    if(index<0)return;
    event.preventDefault();
    const next=event.key==="Home"?0:event.key==="End"?buttons.length-1:(index+(event.key==="ArrowLeft"?-1:1)+buttons.length)%buttons.length;
    buttons[next]?.focus();onChange(options[next][0]);
  }}>{options.map(([id,text])=><button key={id} type="button" aria-pressed={value===id} onClick={()=>onChange(id)}>{text}</button>)}</div>;
}

export function RecordSection({ title, children }) {
  const [open,setOpen]=useState(true),id=useId();
  return <section className="crm-record-section"><h2><button type="button" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(value=>!value)}><ChevronDown size={16} aria-hidden="true"/>{title}</button></h2><div id={id} hidden={!open} className="crm-record-section-content">{children}</div></section>;
}

export function RecordFields({ children }) {
  return <dl className="crm-record-fields">{children}</dl>;
}

export function RecordContext({ title, icon:Icon, children }) {
  return <section><h2>{Icon&&<Icon size={15} aria-hidden="true"/>}{title}</h2><dl>{children}</dl></section>;
}

export function RecordStatus({ tone="neutral", children }) {
  return <span className="crm-record-status" data-tone={tone}>{children}</span>;
}

export function RecordLoading({ label }) {
  return <div className="crm-record-loading" role="status" aria-busy="true"><span>{label}</span><div aria-hidden="true" className="crm-record-loading-grid">{Array.from({length:6},(_,i)=><span key={i}/>)}</div></div>;
}

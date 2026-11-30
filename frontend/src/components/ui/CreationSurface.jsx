import { useId, useLayoutEffect, useRef } from "react";
import { X } from "lucide-react";
import "./creationSurface.css";

// Additive primitive: existing edit dialogs keep their established behavior.
export default function CreationSurface({isOpen,onClose,title,headerActions,footer,children,busy=false,expanded=false,variant="panel"}) {
  const dialog=useRef(null);
  const titleId=useId();
  const previousMode=useRef(expanded);
  useLayoutEffect(()=>{
    const node=dialog.current;
    if(!isOpen||!node)return;
    if(!node.open)node.showModal();
    node.querySelector("[data-creation-initial-focus]")?.focus();
    return ()=>{if(node.open)node.close();};
  },[isOpen]);
  useLayoutEffect(()=>{
    if(!isOpen||previousMode.current===expanded)return;
    previousMode.current=expanded;
    dialog.current?.querySelector("[data-creation-mode-focus]")?.focus();
  },[expanded,isOpen]);
  if(!isOpen)return null;
  return <dialog ref={dialog} className="creation-surface" data-variant={variant} data-expanded={expanded} aria-labelledby={titleId} aria-busy={busy}
    onCancel={event=>{event.preventDefault();if(!busy)onClose();}}>
    <div className="creation-shell">
      <header className="creation-header">
        <div><h2 id={titleId}>{title}</h2>{headerActions}</div>
        <button type="button" className="creation-close" aria-label="Close" disabled={busy} onClick={onClose}><X size={20} aria-hidden="true"/></button>
      </header>
      <div className="creation-body">{children}</div>
      <footer className="creation-footer">{footer}</footer>
    </div>
  </dialog>;
}

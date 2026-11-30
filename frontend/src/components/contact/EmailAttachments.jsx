import { useEffect, useId, useRef, useState } from "react";
import { Paperclip, Upload, X } from "lucide-react";
import { addEmailAttachments, MAX_ATTACHMENT_BYTES, MAX_ATTACHMENT_COUNT } from "./emailAttachmentUtils.js";

const sizeLabel = bytes => bytes >= 1024 * 1024
  ? (bytes / (1024 * 1024)).toFixed(1) + " MiB"
  : Math.max(1, Math.ceil(bytes / 1024)) + " KiB";

export default function EmailAttachments({ files, onChange, disabled }) {
  const input = useRef(null), dropTarget = useRef(null);
  const id = useId();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [rowIds, setRowIds] = useState(() => files.map((_, index) => index));
  const [initialCount] = useState(files.length);
  const nextId = useRef(files.length);
  const [exiting, setExiting] = useState([]);
  const dragDepth = useRef(0);
  // An exit is purely visual. The actual draft is updated synchronously in the
  // event handler, so sending during an exit cannot include a removed file.
  useEffect(() => {
    if (!exiting.length) return;
    const timer = setTimeout(() => setExiting([]), 220);
    return () => clearTimeout(timer);
  }, [exiting]);
  function add(incoming) {
    if (disabled) return;
    const result = addEmailAttachments(files, incoming);
    const added = result.files.length - files.length;
    if (added) {
      const ids = Array.from({length: added}, () => nextId.current++);
      setRowIds(previous => [...previous, ...ids]);
      onChange(result.files);
      setAnnouncement(added === 1 ? "1 file attached." : added + " files attached.");
    } else {
      setAnnouncement("");
    }
    setError(result.error);
  }
  function remove(index, button) {
    if (disabled) return;
    const file = files[index];
    if (!file) return;
    if (document.activeElement === button) dropTarget.current?.focus({preventScroll:true});
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setExiting(previous => [...previous, {id:rowIds[index], index, name:file.name, size:file.size}]);
    }
    setRowIds(previous => previous.filter((_,i) => i !== index));
    onChange(files.filter((_,i) => i !== index));
    setError("");
    setAnnouncement(file.name + " removed.");
  }
  function resetDrag() {
    dragDepth.current = 0;
    setDragging(false);
  }
  const total = files.reduce((sum, file) => sum + file.size, 0);
  const activeDrag = dragging && !disabled;
  const rows = files.map((file,index) => ({file,index,id:rowIds[index]}));
  const visibleRows = [...rows];
  if (!disabled) for (const item of exiting) visibleRows.splice(Math.min(item.index,visibleRows.length),0,{exit:item});
  return <section className="cw-attachments" aria-labelledby={id+"-title"}>
    <div className="cw-attachment-heading">
      <span id={id+"-title"}>Attachments</span>
      <span className="cw-muted cw-attachment-count">{files.length}/{MAX_ATTACHMENT_COUNT} · {total ? sizeLabel(total) : "0 MiB"} / 10 MiB</span>
    </div>
    <div className="cw-attachment-meter" aria-hidden="true"><span style={{transform:"scaleX("+total/MAX_ATTACHMENT_BYTES+")"}}/></div>
    <input ref={input} type="file" multiple hidden disabled={disabled} aria-label="Choose attachments"
      onChange={event => { add(Array.from(event.target.files || [])); event.target.value = ""; }}/>
    <button ref={dropTarget} type="button" className="cw-attachment-drop" data-dragging={activeDrag} disabled={disabled}
      aria-describedby={id+"-hint"} onClick={() => input.current?.click()}
      onDragEnter={event => { event.preventDefault(); if (!disabled && event.dataTransfer.types.includes("Files")) { dragDepth.current++; setDragging(true); } }}
      onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = disabled || !event.dataTransfer.types.includes("Files") ? "none" : "copy"; }}
      onDragLeave={event => { event.preventDefault(); dragDepth.current = Math.max(0,dragDepth.current-1); if (!dragDepth.current) setDragging(false); }}
      onDrop={event => { event.preventDefault(); resetDrag(); add(Array.from(event.dataTransfer.files || [])); }}>
      <span className="cw-attachment-drop-glyph" aria-hidden="true"><Paperclip size={20}/><Upload size={20}/></span>
      <span>{activeDrag ? <strong>Drop files to attach</strong> : <><strong>Choose files</strong> or drag and drop here</>}</span>
    </button>
    <p id={id+"-hint"} className="cw-muted">Up to {MAX_ATTACHMENT_COUNT} files, {MAX_ATTACHMENT_BYTES / (1024*1024)} MiB total. Files are not stored in CRM.</p>
    <span className="cw-sr" role="status">{announcement}</span>
    {visibleRows.length > 0 && <ul className="cw-attachment-list">
      {visibleRows.map(row => row.exit ?
        <li key={"exit-"+row.exit.id} className="cw-attachment-exit" aria-hidden="true"
          onAnimationEnd={event => { if(event.target===event.currentTarget) setExiting(previous=>previous.filter(item=>item.id!==row.exit.id)); }}>
          <div className="cw-attachment-exit-inner"><div className="cw-attachment-row"><Paperclip size={16}/><span className="cw-attachment-name">{row.exit.name}</span><span className="cw-muted">{sizeLabel(row.exit.size)}</span></div></div>
        </li> :
        <li key={row.id} className="cw-attachment-row" data-new={row.id>=initialCount}>
          <Paperclip size={16} aria-hidden="true"/>
          <span className="cw-attachment-name">{row.file.name}</span>
          <span className="cw-muted">{sizeLabel(row.file.size)}</span>
          <button type="button" className="cw-icon cw-attachment-remove" disabled={disabled} aria-label={"Remove "+row.file.name}
            onClick={event => remove(row.index,event.currentTarget)}><X size={16} aria-hidden="true"/></button>
        </li>)}
    </ul>}
    {error && <p role="alert" className="cw-field-error">{error}</p>}
  </section>;
}

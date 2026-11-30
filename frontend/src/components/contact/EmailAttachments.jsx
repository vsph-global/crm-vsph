import { useId, useRef, useState } from "react";
import { Paperclip, X } from "lucide-react";
import { addEmailAttachments, MAX_ATTACHMENT_BYTES } from "./emailAttachmentUtils.js";

const sizeLabel = bytes => bytes >= 1024 * 1024
  ? (bytes / (1024 * 1024)).toFixed(1) + " MiB"
  : Math.max(1, Math.ceil(bytes / 1024)) + " KiB";

export default function EmailAttachments({ files, onChange, disabled }) {
  const input = useRef(null);
  const id = useId();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const dragDepth = useRef(0);
  function add(incoming) {
    if (disabled) return;
    const result = addEmailAttachments(files, incoming);
    onChange(result.files);
    setError(result.error);
  }
  const total = files.reduce((sum, file) => sum + file.size, 0);
  return <section className="cw-attachments" aria-labelledby={id+"-title"}>
    <div className="cw-attachment-heading">
      <span id={id+"-title"}>Attachments</span>
      <span className="cw-muted">{files.length}/5 · {total ? sizeLabel(total) : "0 MiB"} / 10 MiB</span>
    </div>
    <input ref={input} type="file" multiple hidden disabled={disabled} aria-label="Choose attachments"
      onChange={event => { add(Array.from(event.target.files || [])); event.target.value = ""; }}/>
    <button type="button" className="cw-attachment-drop" data-dragging={dragging} disabled={disabled}
      aria-describedby={id+"-hint"} onClick={() => input.current?.click()}
      onDragEnter={event => { event.preventDefault(); if (!disabled && event.dataTransfer.types.includes("Files")) { dragDepth.current++; setDragging(true); } }}
      onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = disabled ? "none" : "copy"; }}
      onDragLeave={event => { event.preventDefault(); dragDepth.current = Math.max(0,dragDepth.current-1); if (!dragDepth.current) setDragging(false); }}
      onDrop={event => { event.preventDefault(); dragDepth.current=0; setDragging(false); add(Array.from(event.dataTransfer.files || [])); }}>
      <Paperclip size={19} aria-hidden="true"/>
      <span><strong>Choose files</strong> or drag and drop here</span>
    </button>
    <p id={id+"-hint"} className="cw-muted">Up to 5 files, {MAX_ATTACHMENT_BYTES / (1024*1024)} MiB total. Files are not stored in CRM.</p>
    {files.length > 0 && <ul className="cw-attachment-list">
      {files.map((file,index) => <li key={index+"-"+file.name}>
        <Paperclip size={16} aria-hidden="true"/>
        <span className="cw-attachment-name">{file.name}</span>
        <span className="cw-muted">{sizeLabel(file.size)}</span>
        <button type="button" className="cw-icon" disabled={disabled} aria-label={"Remove "+file.name}
          onClick={() => { onChange(files.filter((_,i)=>i!==index)); setError(""); }}><X size={16} aria-hidden="true"/></button>
      </li>)}
    </ul>}
    {error && <p role="alert" className="cw-field-error">{error}</p>}
  </section>;
}

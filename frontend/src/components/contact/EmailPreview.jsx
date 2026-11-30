import { useMemo, useState } from "react";
import { Monitor, Smartphone, Paperclip, RefreshCw } from "lucide-react";
import { SlidingTabs } from "./ContactMotion";
import { sizeLabel } from "./emailAttachmentUtils.js";

import { buildEmailPreviewDocument } from "./emailPreviewDocument.js";

export default function EmailPreview({ preview, files, onRetry }) {
  const [device,setDevice] = useState("desktop");
  const email = preview.data;
  const html = email?.html;
  const logo = preview.logo;
  const srcDoc = useMemo(() => html ? buildEmailPreviewDocument(html,logo) : "", [html,logo]);
  if (preview.status === "loading") return <div className="cw-email-preview-status" role="status"><span className="cw-saving-spinner" aria-hidden="true"/> Preparing email preview…</div>;
  if (preview.status === "error") return <div className="cw-email-preview-status"><p role="alert" className="cw-error">{preview.error}</p><p className="cw-muted">Retry, or return to Compose to edit your draft.</p><button type="button" className="cw-button" onClick={onRetry}><RefreshCw size={16} aria-hidden="true"/> Retry preview</button></div>;
  return <section className="cw-email-preview" aria-label="Recipient preview">
    <div className="cw-email-preview-toolbar">
      <span className="cw-email-preview-label">{device==="desktop"?<Monitor size={16} aria-hidden="true"/>:<Smartphone size={16} aria-hidden="true"/>} Recipient view</span>
      <SlidingTabs className="cw-email-device-tabs" label="Preview viewport" options={[["desktop","Desktop"],["mobile","Mobile"]]} value={device} onChange={setDevice}/>
    </div>
    <div className="cw-email-preview-stage">
      <article className="cw-email-envelope" data-device={device}>
        <div className="cw-email-envelope-header">
          <h3>{email.subject || "(No subject)"}</h3>
          <dl><div><dt>From</dt><dd>{email.from}</dd></div><div><dt>To</dt><dd>{email.to}</dd></div></dl>
        </div>
        {email.html ? <iframe title="Rendered email message" sandbox="" referrerPolicy="no-referrer" srcDoc={srcDoc} className="cw-email-preview-frame"/> : <div className="cw-email-preview-text">{email.text}</div>}
        {files.length>0 && <div className="cw-email-preview-attachments"><span className="cw-email-preview-label"><Paperclip size={16} aria-hidden="true"/> {files.length} {files.length===1?"attachment":"attachments"}</span><ul>{files.map((file,index)=><li key={index} className="cw-attachment-row"><Paperclip size={16} aria-hidden="true"/><span className="cw-attachment-name">{file.name}</span><span className="cw-muted">{sizeLabel(file.size)}</span></li>)}</ul></div>}
      </article>
    </div>
    <p className="cw-muted cw-email-preview-note">Preview only. Email clients may render differently. External images and interactive content are blocked; the bundled VSPH logo is shown when available.</p>
  </section>;
}

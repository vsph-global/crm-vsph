import { useMemo, useState } from "react";
import { Monitor, Smartphone, Paperclip, RefreshCw } from "lucide-react";
import { SlidingTabs } from "./ContactMotion";
import { sizeLabel } from "./emailAttachmentUtils.js";

// Template contents are inert while parsed. The isolated document is additionally
// sandboxed and uses a deny-by-default CSP, including a block on remote images.
function previewDocument(html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  const blocked = "script,meta,base,link,iframe,frame,frameset,object,embed,form,input,button,textarea,select,template,noscript,svg,math";
  template.content.querySelectorAll(blocked).forEach(node => node.remove());
  for (const node of template.content.querySelectorAll("*")) {
    for (const attribute of [...node.attributes]) {
      if (/^(on|href$|xlink:href$|action$|formaction$|srcdoc$|ping$|autofocus$|target$|download$)/i.test(attribute.name)) node.removeAttribute(attribute.name);
    }
  }
  return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; font-src data:; base-uri \'none\'; form-action \'none\'"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html{overflow-wrap:anywhere}body{margin:0;padding:12px;font:14px Arial,sans-serif;color:#202124}img{max-width:100%}</style></head><body>'+template.innerHTML+'</body></html>';
}

export default function EmailPreview({ preview, files, onRetry }) {
  const [device,setDevice] = useState("desktop");
  const email = preview.data;
  const srcDoc = useMemo(() => email?.html ? previewDocument(email.html) : "", [email?.html]);
  if (preview.status === "loading") return <div className="cw-email-preview-status" role="status"><span className="cw-saving-spinner" aria-hidden="true"/> Preparing email preview…</div>;
  if (preview.status === "error") return <div className="cw-email-preview-status"><p role="alert" className="cw-error">{preview.error}</p><button type="button" className="cw-button" onClick={onRetry}><RefreshCw size={16} aria-hidden="true"/> Retry preview</button></div>;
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
    <p className="cw-muted cw-email-preview-note">Preview only. Email clients may render differently. External images and interactive content are blocked here.</p>
  </section>;
}

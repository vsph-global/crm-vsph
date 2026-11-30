const BRAND_LOGO = "https://app.vsph.in/vsph-logo-email.png";
const LOCAL_LOGO = "/vsph-logo-email.png";
const CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'";

const escapeAttribute = value => value.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

// Only the known, bundled asset is fetched; no address from template markup is
// ever passed to fetch. Its data URL can be rendered in the opaque iframe.
export async function loadPreviewLogo(html, signal) {
  if (!html?.includes(BRAND_LOGO)) return "";
  try {
    const response = await fetch(LOCAL_LOGO, { signal, credentials:"same-origin", cache:"force-cache" });
    if (!response.ok) return "";
    const blob = await response.blob();
    if (blob.type !== "image/png" || blob.size > 2 * 1024 * 1024) return "";
    return await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
      reader.onerror = reader.onabort = () => resolve("");
      reader.readAsDataURL(blob);
    });
  } catch {
    return "";
  }
}

// Parse only inside an inert template: do not attach untrusted markup to the
// CRM document, even briefly. Preserve ordinary full-document body styling.
export function buildEmailPreviewDocument(html, logoData = "") {
  const template = document.createElement("template");
  template.innerHTML = html.replace(/<body(?=[\s>])/i, "<div data-crm-preview-body").replace(/<\/body\s*>/i, "</div>");
  const blocked = "script,meta,base,link,iframe,frame,frameset,object,embed,form,input,button,textarea,select,template,noscript,svg,math,audio,video";
  template.content.querySelectorAll(blocked).forEach(node => node.remove());
  for (const node of template.content.querySelectorAll("*")) {
    for (const attribute of [...node.attributes]) {
      if (/^(on|href$|xlink:href$|action$|formaction$|srcdoc$|srcset$|ping$|autofocus$|target$|download$|contenteditable$|tabindex$|accesskey$)/i.test(attribute.name)) node.removeAttribute(attribute.name);
    }
    if (node.localName === "img") {
      const src = node.getAttribute("src") || "";
      if (src === BRAND_LOGO && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(logoData)) node.setAttribute("src", logoData);
      else if (!/^data:image\/(?:png|jpeg|gif|webp);base64,/i.test(src)) node.removeAttribute("src");
    }
  }
  const body = template.content.querySelector("[data-crm-preview-body]");
  const bodyAttributes = body ? ["style","class","dir","lang","bgcolor","text","id"]
    .filter(name => body.hasAttribute(name))
    .map(name => ' '+name+'="'+escapeAttribute(body.getAttribute(name))+'"').join("") : "";
  if (body) {
    while (body.firstChild) body.parentNode.insertBefore(body.firstChild, body);
    body.remove();
  }
  return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+CSP+'"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html{overflow-wrap:anywhere}body{margin:0;padding:12px;font:14px Arial,sans-serif;color:#202124}img{max-width:100%}</style></head><body'+bodyAttributes+'>'+template.innerHTML+'</body></html>';
}

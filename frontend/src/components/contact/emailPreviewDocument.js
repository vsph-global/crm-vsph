import { publicAsset } from "../../utils/deployment.js";

// Continue rendering the fixed legacy logo reference in stored email templates.
const BRAND_LOGOS = new Set(["https://app.vsph.in/crm/vsph-logo-email.png", "https://app.vsph.in/vsph-logo-email.png"]);
const LOCAL_LOGO = publicAsset("vsph-logo-email.png");
const CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'";

const escapeAttribute = value => value.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

// Only the known, bundled asset is fetched; no address from template markup is
// ever passed to fetch. Its data URL can be rendered in the opaque iframe.
export async function loadPreviewLogo(html, signal) {
  if (!html || ![...BRAND_LOGOS].some(url => html.includes(url))) return "";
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

// HTML fragment parsing in a detached template contents document uses the
// native HTML parser with an HTML root context, without an active browsing
// context. Do not adopt any of these nodes into the CRM document.
export function buildEmailPreviewDocument(html, logoData = "") {
  const template = document.createElement("template");
  const root = template.content.ownerDocument.createElement("html");
  root.innerHTML = html;
  const blocked = "script,meta,base,link,iframe,frame,frameset,object,embed,form,input,button,textarea,select,template,noscript,svg,math,audio,video";
  root.querySelectorAll(blocked).forEach(node => node.remove());
  let logoCount = 0;
  for (const node of root.querySelectorAll("*")) {
    if (node.localName === "a" && node.hasAttribute("href")) node.setAttribute("data-crm-preview-link", "");
    for (const attribute of [...node.attributes]) {
      if (/^(on|href$|xlink:href$|action$|formaction$|srcdoc$|srcset$|ping$|autofocus$|target$|download$|contenteditable$|tabindex$|accesskey$|background$)/i.test(attribute.name)) node.removeAttribute(attribute.name);
      if (attribute.name === "src" && node.localName !== "img") node.removeAttribute("src");
    }
    if (node.localName === "img") {
      const src = node.getAttribute("src") || "";
      if (BRAND_LOGOS.has(src) && logoCount < 2 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(logoData)) {
        node.setAttribute("src", logoData);
        logoCount++;
      } else if (!/^data:image\/(?:png|jpeg|gif|webp);base64,/i.test(src)) node.removeAttribute("src");
    }
  }
  const body = root.querySelector("body");
  const bodyAttributes = body ? ["style","class","dir","lang","bgcolor","text","id"]
    .filter(name => body.hasAttribute(name))
    .map(name => ' '+name+'="'+escapeAttribute(body.getAttribute(name))+'"').join("") : "";
  const styles = [...root.querySelectorAll("head style")].map(node => node.outerHTML).join("");
  return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+CSP+'"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html{overflow-wrap:anywhere}body{margin:0;padding:12px;font:14px Arial,sans-serif;color:#202124}img{max-width:100%}a[data-crm-preview-link]{color:#0000ee;text-decoration:underline}</style>'+styles+'</head><body'+bodyAttributes+'>'+(body?.innerHTML||"")+'</body></html>';
}

import {isReadyTemplate} from "./templateLibrary.js";
// Carry the stored plain-text alternative only while the selected HTML is unchanged.
export function campaignTemplateBody(templates,id,html){
 const selected=templates.find(t=>t.email_template_id===id&&isReadyTemplate(t));
 return {body_html:html,...(selected&&selected.body_html===html&&typeof selected.body_text==="string"?{body_text:selected.body_text}:{})};
}

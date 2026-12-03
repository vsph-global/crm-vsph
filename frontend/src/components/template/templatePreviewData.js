// Fixed synthetic values only. This is a visual approximation, not a delivery renderer.
export const SAMPLE_TEMPLATE_VALUES=Object.freeze({
 contact_firstname:"Alex",contact_lastname:"Morgan",contact_name:"Alex Morgan",contact_email:"alex@example.invalid",
 employee_name:"Demo Sender",employee_email:"sender@example.invalid",company_name:"Example Organization",
 company_tagline:"Innovation. Technology. People.",company_website:"https://example.invalid",current_date:"3 December 2026"
});
const MAX_BYTES=1024*1024,MAX_PLACEHOLDERS=4096;
const bytes=value=>new TextEncoder().encode(value).byteLength;
const fallback=html=>html.replace(/<(script|style)[\s\S]*?<\/\1>/gi," ").replace(/<br\s*\/?>/gi,"\n").replace(/<\/(p|div|tr|h[1-6])>/gi,"\n").replace(/<[^>]*>/g," ").replace(/[ \t]+/g," ").replace(/ *\n */g,"\n").replace(/\n\s*\n\s*/g,"\n\n").trim();
export function prepareTemplatePreview(record,personalization="sample"){
 const fields=[record?.subject,record?.body_html,record?.body_text].map(value=>String(value??""));
 if(fields.reduce((total,value)=>total+bytes(value),0)>MAX_BYTES)throw new Error("This template is too large to preview.");
 const unknown=new Set();
 const render=value=>{
  let count=0;
  return value.replace(/\{\{(\w+)\}\}/g,(match,key)=>{
   if(++count>MAX_PLACEHOLDERS)throw new Error("This template contains too many placeholders to preview.");
   if(!Object.hasOwn(SAMPLE_TEMPLATE_VALUES,key)){unknown.add(key);return match;}
   return personalization==="raw"?match:SAMPLE_TEMPLATE_VALUES[key];
  });
 };
 const [subject,html,explicitText]=fields.map(render);
 const text=explicitText||fallback(html);
 if(bytes(subject)+bytes(html)+bytes(text)>MAX_BYTES)throw new Error("This template is too large after personalization.");
 return {subject,html,text,generatedText:!explicitText&&Boolean(html.trim()),unknown:[...unknown],empty:!html.trim()&&!text.trim()};
}

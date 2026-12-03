export const TEMPLATE_VARIABLE_GROUPS=Object.freeze([
 {name:"Contact",items:[["contact_firstname","Contact First Name"],["contact_lastname","Contact Last Name"],["contact_name","Contact Full Name"],["contact_email","Contact Email"]]},
 {name:"Sender",items:[["employee_name","Your Name (sender)"],["employee_email","Your Email (sender)"]]},
 {name:"Organization",items:[["company_name","Company Name"],["company_tagline","Company Tagline"],["company_website","Company Website"]]},
 {name:"General",items:[["current_date","Current Date"]]}
]);
export const VARIABLE_FIELDS=Object.freeze([["subject","Subject"],["body_html","HTML source"],["body_text","Plain text"]]);
export function searchTemplateVariables(query=""){
 const q=String(query).trim().toLowerCase();
 return TEMPLATE_VARIABLE_GROUPS.map(group=>({name:group.name,items:group.items.filter(([key,label])=>!q||[group.name,key,label,"{{"+key+"}}"].some(s=>s.toLowerCase().includes(q)))})).filter(group=>group.items.length);
}

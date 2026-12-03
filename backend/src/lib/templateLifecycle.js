import {readVisualBlocks,hasVisualContent} from "./visualTemplate.js";
const invalid=(message,status=400)=>Object.assign(new Error(message),{status});
export const TEMPLATE_CATEGORIES=Object.freeze(["UNCATEGORIZED","ONBOARDING","SALES_OUTREACH","CLIENT_RELATIONS","FINANCE","OPERATIONS","MARKETING","ACCOUNT_SECURITY"]);
export function normalizeTemplateInput(input={}){
 if(!input||typeof input!=="object"||Array.isArray(input))throw invalid("Invalid template.");
 const data={};
 for(const key of ["name","subject","body_html","body_text"]){
  if(input[key]===undefined)continue;
  if(key==="body_text"&&input[key]===null){data[key]=null;continue;}
  if(typeof input[key]!=="string")throw invalid("Invalid template "+key+".");
  // Preserve authored HTML/text, including significant whitespace.
  data[key]=key==="name"||key==="subject"?input[key].trim():input[key];
 }
 if(input.category!==undefined){if(!TEMPLATE_CATEGORIES.includes(input.category))throw invalid("Invalid template category.");data.category=input.category;}
 if(input.status!==undefined){if(!["READY","DRAFT"].includes(input.status))throw invalid("Invalid template status.");data.status=input.status;}
 if(input.is_default!==undefined){if(typeof input.is_default!=="boolean")throw invalid("Invalid default flag.");data.is_default=input.is_default;}
 return data;
}
export function resolveTemplateWrite(data,existing=null){
 if(data.category!==undefined&&!TEMPLATE_CATEGORIES.includes(data.category))throw invalid("Invalid template category.");
 const status=data.status??existing?.status??"READY";
 if(!["READY","DRAFT"].includes(status))throw invalid("Invalid template status.");
 const next={...existing,...data,status};
 if(status==="DRAFT"){
  if(data.is_default===true||(existing?.is_default&&data.is_default!==false))throw invalid("A draft cannot be the default template. Unset the default first.");
  return {...data,status,is_default:false,...(!next.name?.trim()?{name:"Untitled template"}:{}),...(!existing?{subject:next.subject??"",body_html:next.body_html??""}:{})};
 }
 for(const [key,label] of [["name","Template name"],["subject","Subject"],["body_html","Body"]])if(typeof next[key]!=="string"||!next[key].trim())throw invalid(label+" is required.");
 const visual=readVisualBlocks({body_html:next.body_html},{htmlOnly:true});
 if(visual!==null&&!hasVisualContent(visual))throw invalid("Add message content before marking ready.");
 return {...data,status};
}
export function assertDeliveryTemplate(template){
 if(!template)throw invalid("Email template not found.",404);
 if(template.status!==undefined&&template.status!=="READY")throw invalid("Draft templates cannot be used for email delivery.",409);
 return template;
}
export async function findDeliveryTemplate(findTemplate,tenantFk,id){
 if(id===undefined||id===null||id==="")return null;
 if(typeof id!=="string"||id.length>191)throw invalid("Invalid email template.");
 if(!tenantFk)throw invalid("Email template not found.",404);
 return assertDeliveryTemplate(await findTemplate({where:{email_template_id:id,tenant_fk:tenantFk},select:{email_template_id:true,name:true,status:true}}));
}

// Copy the stored snapshot, not client-supplied fields. Limit name to the schema's VARCHAR(191).
export function duplicateTemplateData(source){
 if(!source)throw invalid("Template not found.",404);
 return {name:[...source.name].slice(0,184).join("")+" (copy)",subject:source.subject,body_html:source.body_html,body_text:source.body_text??null,category:source.category??"UNCATEGORIZED",status:"DRAFT",is_default:false};
}

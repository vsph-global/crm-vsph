import {readVisualBlocks} from "./visualTemplate.js";
import {resolveTemplateWrite,duplicateTemplateData} from "./templateLifecycle.js";

// Serialize default changes for the tenant even when it has no default yet.
// A failed create/update rolls back clearing the old default.
export function writeTemplate(db,tenantFk,{id,data,expected}){
  return db.$transaction(async tx=>{
    const rows=await tx.$queryRaw`SELECT tenant_id FROM tenants WHERE tenant_id = ${tenantFk} FOR UPDATE`;
    if(!rows.length){const error=new Error("Organization not found.");error.status=404;throw error;}
    let existing=null;
    if(id){
      existing=await tx.email_template.findFirst({where:{email_template_id:id,tenant_fk:tenantFk}});
      if(!existing){const error=new Error("Template not found.");error.status=404;throw error;}
      if(expected!==undefined)assertTemplateSnapshot(existing,expected);
    }
    data=resolveTemplateWrite(data,existing);
    if(data.is_default===true){
      await tx.email_template.updateMany({where:{tenant_fk:tenantFk,is_default:true,...(id?{email_template_id:{not:id}}:{})},data:{is_default:false}});
    }
    return id
      ?tx.email_template.update({where:{email_template_id:id,tenant_fk:tenantFk},data})
      :tx.email_template.create({data:{...data,tenant_fk:tenantFk}});
  });
}

export function duplicateTemplate(db,tenantFk,id){
 return db.$transaction(async tx=>{
  const rows=await tx.$queryRaw`SELECT tenant_id FROM tenants WHERE tenant_id = ${tenantFk} FOR UPDATE`;
  if(!rows.length)throw Object.assign(new Error("Organization not found."),{status:404});
  const source=await tx.email_template.findFirst({where:{email_template_id:id,tenant_fk:tenantFk}});
  const data=resolveTemplateWrite(duplicateTemplateData(source));
  return tx.email_template.create({data:{...data,tenant_fk:tenantFk}});
 });
}

export function assertTemplateSnapshot(existing,expected){
 if(!expected||typeof expected!=="object"||Array.isArray(expected))throw Object.assign(new Error("Template snapshot is required."),{status:400});
 const fields=["name","subject","body_html","body_text","status","category","is_default"];
 if(!fields.every(key=>Object.hasOwn(expected,key))||typeof expected.updated_at!=="string"||!Number.isFinite(Date.parse(expected.updated_at)))throw Object.assign(new Error("Invalid template snapshot."),{status:400});
 if(fields.some(key=>(existing[key]??null)!==expected[key])||new Date(existing.updated_at).getTime()!==Date.parse(expected.updated_at))throw Object.assign(new Error("Template changed since it was opened. Reload before saving."),{status:409});
}
export async function createVisualUpgrade(db,tenantFk,id,data,expected){
 return db.$transaction(async tx=>{
  const rows=await tx.$queryRaw`SELECT tenant_id FROM tenants WHERE tenant_id = ${tenantFk} FOR UPDATE`;
  if(!rows.length)throw Object.assign(new Error("Organization not found."),{status:404});
  const original=await tx.email_template.findFirst({where:{email_template_id:id,tenant_fk:tenantFk}});
  if(!original)throw Object.assign(new Error("Template not found."),{status:404});
  assertTemplateSnapshot(original,expected);
  const blocks=readVisualBlocks(data);
  if(!blocks?.length)throw Object.assign(new Error("Invalid visual upgrade content."),{status:400});
  const candidate=resolveTemplateWrite({...data,status:"DRAFT",is_default:false});
  return tx.email_template.create({data:{...candidate,tenant_fk:tenantFk}});
 });
}

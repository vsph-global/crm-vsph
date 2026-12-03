import {resolveTemplateWrite,duplicateTemplateData} from "./templateLifecycle.js";

// Serialize default changes for the tenant even when it has no default yet.
// A failed create/update rolls back clearing the old default.
export function writeTemplate(db,tenantFk,{id,data}){
  return db.$transaction(async tx=>{
    const rows=await tx.$queryRaw`SELECT tenant_id FROM tenants WHERE tenant_id = ${tenantFk} FOR UPDATE`;
    if(!rows.length){const error=new Error("Organization not found.");error.status=404;throw error;}
    let existing=null;
    if(id){
      existing=await tx.email_template.findFirst({where:{email_template_id:id,tenant_fk:tenantFk}});
      if(!existing){const error=new Error("Template not found.");error.status=404;throw error;}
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

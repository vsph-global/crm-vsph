import {prisma} from "../lib/prisma.js";
import {isTemplateManager, STARTER_TEMPLATES, templateData, taskInputError} from "../lib/taskTemplates.js";
const tenant=req=>req.user.tenantFk;
function replyError(res,error){
  if(error.status)return res.status(error.status).json({success:false,message:error.message});
  console.error("Task template operation failed:",error.code||error.name);
  return res.status(500).json({success:false,message:"Task template operation failed."});
}
export async function listTaskTemplates(req,res){
  try{
    if(!tenant(req))throw taskInputError("Organization context required.",403);
    const page=Number(req.query.page??1),limit=Number(req.query.limit??20);
    if(!Number.isInteger(page)||page<1||page>10000||!Number.isInteger(limit)||limit<1||limit>50)throw taskInputError("Invalid pagination.");
    const where={tenant_fk:tenant(req),...(!isTemplateManager(req.user)||req.query.active==="1"?{active:true}:{})};
    const [data,totalRecords]=await prisma.$transaction([prisma.task_template.findMany({where,orderBy:[{name:"asc"},{template_id:"asc"}],skip:(page-1)*limit,take:limit}),prisma.task_template.count({where})]);
    return res.json({success:true,data,starters:STARTER_TEMPLATES,pagination:{totalRecords,currentPage:page,totalPages:Math.ceil(totalRecords/limit)}});
  }catch(error){return replyError(res,error);}
}
export async function createTaskTemplate(req,res){
  try{
    if(!isTemplateManager(req.user))throw taskInputError("Only organization managers can administer templates.",403);
    const data=await prisma.task_template.create({data:{...templateData(req.body),tenant_fk:tenant(req)}});
    return res.status(201).json({success:true,data});
  }catch(error){return replyError(res,error);}
}
export async function updateTaskTemplate(req,res){
  try{
    if(!isTemplateManager(req.user))throw taskInputError("Only organization managers can administer templates.",403);
    const where={template_id:req.params.id,tenant_fk:tenant(req)};
    const data=await prisma.$transaction(async tx=>{
      const rows=await tx.$queryRaw`SELECT template_id FROM task_templates WHERE template_id = ${req.params.id} AND tenant_fk = ${tenant(req)} FOR UPDATE`;
      if(!rows.length)throw taskInputError("Template unavailable.",404);
      const previous=await tx.task_template.findFirst({where});
      return tx.task_template.update({where:{...where,template_id:previous.template_id},data:templateData({...previous,...req.body})});
    });
    return res.json({success:true,data});
  }catch(error){return replyError(res,error);}
}

import { prisma } from "../lib/prisma.js";
import { getTenantFilter } from "../middleware/auth.middleware.js";
import { opportunityWrite, opportunityRelations } from "../lib/crmWrites.js";
import {OpportunityQueryError,buildOpportunityListQuery,buildOpportunityFilterOptions} from "../lib/opportunityListQuery.js";
import {canDoAction} from "../lib/modules.js";
import {opportunityRelationInclude,serializeOpportunity} from "../lib/opportunityRead.js";

export const getOpportunities = async (req, res) => {
  try {
    const scope=getTenantFilter(req);
    const canViewAccounts=canDoAction(req.user,"ACCOUNTS","VIEW");
    const {page,limit:take,skip,where,orderBy}=buildOpportunityListQuery(req.query,scope,req.user.id,{canViewAccounts});
    const [opportunities, totalRecords] = await Promise.all([
      prisma.opportunity.findMany({
        where,
        skip,
        take,
        orderBy,
        include:opportunityRelationInclude,
      }),
      prisma.opportunity.count({ where }),
    ]);

    console.log("Opportunities Fetched Successfully");

    res.status(200).json({
      success: true,
      data: opportunities.map(row=>serializeOpportunity(row,req.user)),
      pagination: {
        totalRecords,
        currentPage: Number(page),
        totalPages: Math.ceil(totalRecords / take),
      },
    });
  } catch (error) {
    if(error instanceof OpportunityQueryError)return res.status(400).json({success:false,message:error.message});
    console.error("Error fetching opportunities:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to load opportunities" });
  }
};

export const getOpportunityFilterOptions=async(req,res)=>{
  try{
    const {model,id,label,args}=buildOpportunityFilterOptions(req.query,getTenantFilter(req),{canViewAccounts:canDoAction(req.user,"ACCOUNTS","VIEW")});
    const rows=await prisma[model].findMany(args);
    return res.json({success:true,data:rows.slice(0,50).map(row=>({id:row[id],label:row[label]})),hasMore:rows.length>50});
  }catch(error){
    if(error instanceof OpportunityQueryError)return res.status(400).json({success:false,message:error.message});
    console.error("Error fetching opportunity filter options:",error);
    return res.status(500).json({success:false,message:"Failed to load opportunity filter options"});
  }
};

// GET /api/opportunities/:id
export const getOpportunityById = async (req, res) => {
  try {
    const { id } = req.params;

    const opportunity = await prisma.opportunity.findUnique({
      where: { opportunity_id: id, ...getTenantFilter(req) },
      include:opportunityRelationInclude,
    });

    if (!opportunity) {
      return res.status(404).json({ success: false, message: "Opportunity not found" });
    }

    res.status(200).json({ success: true, data: serializeOpportunity(opportunity,req.user) });
  } catch (error) {
    console.error("Error fetching opportunity:", error);
    res.status(500).json({ success: false, message: "Failed to load opportunity" });
  }
};

async function checkRelations(data,tenantId){
  for(const [field,[model,key,deleted]] of Object.entries(opportunityRelations)){
    if(!data[field])continue;
    const linked=await prisma[model].findFirst({where:{[key]:data[field],tenant_fk:tenantId,...(deleted?{[deleted]:null}:{})},select:{[key]:true}});
    if(!linked)return "Invalid organization reference: "+field;
  }
  return null;
}
export const createOpportunity = async (req,res)=>{
  try{
    const tenantId=req.user.role==="SUPER_ADMIN"?req.body.tenant_fk:req.user.tenantFk;
    if(!tenantId)return res.status(400).json({success:false,message:"No tenant context."});
    const result=opportunityWrite(req.body);
    if(result.error)return res.status(400).json({success:false,message:result.error});
    const error=await checkRelations(result.data,tenantId);
    if(error)return res.status(400).json({success:false,message:error});
    const data=await prisma.opportunity.create({data:{...result.data,tenant_fk:tenantId}});
    res.status(201).json({success:true,message:"Opportunity created",data});
  }catch(error){
    console.error("Error creating opportunity:",error);
    res.status(500).json({success:false,message:"Could not create opportunity."});
  }
};
export const updateOpportunity = async (req,res)=>{
  try{
    const where={opportunity_id:req.params.id,...getTenantFilter(req)};
    const existing=await prisma.opportunity.findFirst({where});
    if(!existing)return res.status(404).json({success:false,message:"Opportunity not found."});
    const result=opportunityWrite(req.body,existing);
    if(result.error)return res.status(400).json({success:false,message:result.error});
    const error=await checkRelations(result.data,existing.tenant_fk);
    if(error)return res.status(400).json({success:false,message:error});
    const data=await prisma.opportunity.update({where:{...where,tenant_fk:existing.tenant_fk},data:result.data});
    res.json({success:true,message:"Opportunity updated",data});
  }catch(error){
    console.error("Error updating opportunity:",error);
    res.status(500).json({success:false,message:"Could not update opportunity."});
  }
};

// DELETE /api/opportunities/:id
export const deleteOpportunity = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await prisma.opportunity.deleteMany({
      where: { opportunity_id: id, ...getTenantFilter(req) },
    });

    if (!deleted.count) {
      return res.status(404).json({ success: false, message: "Opportunity not found" });
    }

    res.status(200).json({ success: true, deletedCount: deleted.count, message: "Opportunity deleted" });
  } catch (error) {
    console.error("Error deleting opportunity:", error);
    res.status(500).json({ success: false, message: "Could not delete opportunity" });
  }
};

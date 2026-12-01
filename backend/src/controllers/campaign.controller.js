import { CampaignQueryError, buildCampaignListQuery, buildCampaignOwnerOptions, projectCampaignOwner } from "../lib/campaignListQuery.js";
import { resolveCampaignOwner } from "../lib/campaignOwnership.js";
import { prisma } from "../lib/prisma.js";
import { getTenantFilter } from "../middleware/auth.middleware.js";

const cleanName = (value) => {
  if (typeof value !== "string") return null;
  const name = value.trim();
  return name ? name.slice(0, 191) : null;
};

export const getCampaigns = async (req, res) => {
  try {
    const {page,limit:take,skip,where,orderBy,discovery}=buildCampaignListQuery(req.query,getTenantFilter(req),req.user.id);

    const [campaigns, totalRecords] = await Promise.all([
      prisma.campaign.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          user: { select: { user_name: true, tenant_fk: true, user_role: true } },
          ...(!discovery ? {_count:{select:{contacts:true,opportunities:true}}} : {}),
        },
      }),
      prisma.campaign.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: campaigns.map(projectCampaignOwner),
      pagination: {
        totalRecords,
        currentPage: Number(page),
        totalPages: Math.ceil(totalRecords / take),
      },
    });
  } catch (error) {
    if(error instanceof CampaignQueryError)return res.status(400).json({success:false,message:error.message});
    console.error("Error fetching campaigns:", error);
    res.status(500).json({success:false,message:"Could not load campaigns."});
  }
};

export const getCampaignOwnerOptions = async (req,res) => {
  try{
    const rows=await prisma.user.findMany(buildCampaignOwnerOptions(req.query,getTenantFilter(req)));
    return res.json({success:true,data:rows.slice(0,50).map(row=>({id:row.user_id,label:row.user_name})),hasMore:rows.length>50});
  }catch(error){
    if(error instanceof CampaignQueryError)return res.status(400).json({success:false,message:error.message});
    console.error("Error fetching campaign owner options:",error);
    return res.status(500).json({success:false,message:"Could not load campaign owners."});
  }
};

export const createCampaign = async (req, res) => {
  try {
    const name = cleanName(req.body?.campaign_name);
    if (!name) {
      return res.status(400).json({ success: false, message: "Campaign name is required" });
    }

    let tenantId = req.user.tenantFk;
    if (req.user.role === "SUPER_ADMIN" && req.body.tenant_fk) {
      tenantId = req.body.tenant_fk;
    }
    if (!tenantId) {
      return res.status(400).json({ success: false, message: "No tenant context for this campaign" });
    }

    const owner = await resolveCampaignOwner(prisma, tenantId, req.body?.campaign_user_fk);
    if (!owner.ok) return res.status(400).json({success:false,message:"Select a campaign owner from this organization."});
    const campaign = await prisma.campaign.create({
      data: {
        tenant_fk: tenantId,
        campaign_name: name,
        campaign_user_fk: owner.owner,
      },
    });

    res.status(201).json({ success: true, message: "Campaign created", data: campaign });
  } catch (error) {
    console.error("Error creating campaign:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

// GET /api/campaigns/:id
export const getCampaignById = async (req, res) => {
  try {
    const { id } = req.params;

    const campaign = await prisma.campaign.findUnique({
      where: { campaign_id: id, ...getTenantFilter(req) },
      include: {
        user: { select: { user_name: true } },
        _count: { select: { contacts: true, opportunities: true } },
        contacts: {
          select: {
            contact_id: true,
            contact_firstname: true,
            contact_lastname: true,
            contact_professional_email: true,
            contact_call_status: true,
          },
          orderBy: { contact_created_at: "desc" },
        },
        opportunities: {
          select: {
            opportunity_id: true,
            opportunity_name: true,
            opportunity_stage: true,
            opportunity_close_date: true,
          },
          orderBy: { opportunity_created_at: "desc" },
        },
      },
    });

    if (!campaign) {
      return res.status(404).json({ success: false, message: "Campaign not found" });
    }

    res.status(200).json({ success: true, data: campaign });
  } catch (error) {
    console.error("Error fetching campaign:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const updateCampaign = async (req, res) => {
  try {
    const { id } = req.params;
    const name = cleanName(req.body?.campaign_name);
    if (!name) {
      return res.status(400).json({ success: false, message: "Campaign name is required" });
    }

    const existing = await prisma.campaign.findFirst({where:{campaign_id:id,...getTenantFilter(req)},select:{tenant_fk:true}});
    if (!existing) return res.status(404).json({success:false,message:"Campaign not found"});
    const owner = req.body.campaign_user_fk === undefined ? null : await resolveCampaignOwner(prisma, existing.tenant_fk, req.body.campaign_user_fk);
    if (owner && !owner.ok) return res.status(400).json({success:false,message:"Select a campaign owner from this organization."});
    const campaign = await prisma.campaign.update({
      where: { campaign_id: id, tenant_fk:existing.tenant_fk, ...getTenantFilter(req) },
      data: {
        campaign_name: name,
        ...(req.body.campaign_user_fk !== undefined
          ? { campaign_user_fk: owner.owner }
          : {}),
      },
    });

    res.status(200).json({ success: true, message: "Campaign updated", data: campaign });
  } catch (error) {
    console.error("Error updating campaign:", error);
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Campaign not found" });
    }
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const deleteCampaign = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await prisma.campaign.updateMany({
      where: { campaign_id: id, campaign_deleted_at: null, ...getTenantFilter(req) },
      data: { campaign_deleted_at: new Date() },
    });

    if (!deleted.count) {
      return res.status(404).json({ success: false, message: "Campaign not found" });
    }

    res.status(200).json({ success: true, message: "Campaign deleted" });
  } catch (error) {
    console.error("Error deleting campaign:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

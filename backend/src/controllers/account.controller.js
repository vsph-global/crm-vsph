import { prisma } from "../lib/prisma.js";
import { findOrCreateIndustry } from "../lib/industries.js";
import { getTenantFilter } from "../middleware/auth.middleware.js";
import { AccountQueryError, buildAccountListQuery, buildAccountFilterOptions } from "../lib/accountListQuery.js";
import {loadAccountContext} from "../lib/accountContext.js";
import {canDoAction} from "../lib/modules.js";

// The DB enum stores uppercase values; the form shows friendly labels.
const ACCOUNT_TYPES = ["Customer", "Prospect", "Partner", "Reseller", "Distributor", "Competitor"];

const ACCOUNT_TYPE_BY_LABEL = {
  CUSTOMER: "CUSTOMER",
  PROSPECT: "PROSPECT",
  PARTNER: "PARTNER",
  RESELLER: "RESELLER",
  DISTRIBUTOR: "DISTRIBUTOR",
  COMPETITOR: "COMPETITER", // legacy enum spelling
  COMPETITER: "COMPETITER",
};

export const normalizeAccountType = (value) =>
  ACCOUNT_TYPE_BY_LABEL[String(value || "").trim().toUpperCase()] || undefined;

export const getAccountTypes = async (req, res) => {
  try {
    res.status(200).json({ success: true, data: ACCOUNT_TYPES });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

export const getAccounts = async (req, res) => {
  try {
    const tenantScope=getTenantFilter(req);
    const {page,limit:take,skip,where,orderBy,context}=buildAccountListQuery(req.query,tenantScope,req.user.id);

    // Run both count and findMany concurrently for better performance
    const [accounts, totalRecords] = await Promise.all([
      prisma.account.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          owner: {
            select: { user_id: true }, // Fetch the owner's name so we can display it in the table
          },
          industry: {
            select: { industry_name: true, tenant_fk: true },
          },
          account_billing_address: true,
          account_shipping_address: true,
        },
      }),
      prisma.account.count({ where }),
    ]);

    const enriched=context?await loadAccountContext(prisma,accounts,req.user,tenantScope):accounts;
    console.log("Accounts Fetched Successfully");

    res.status(200).json({
      success: true,
      data: enriched.map((acc) => ({
        ...acc,
        industry: acc.industry?.tenant_fk===acc.tenant_fk?{industry_name:acc.industry.industry_name}:null,
        account_industry: acc.industry?.tenant_fk===acc.tenant_fk?acc.industry.industry_name:"",
        account_city: acc.account_city || acc.account_billing_address?.[0]?.billing_city || "",
        account_country: acc.account_country || acc.account_billing_address?.[0]?.billing_country || "",
      })),
      pagination: {
        totalRecords,
        currentPage: Number(page),
        totalPages: Math.ceil(totalRecords / take),
      },
    });
  } catch (error) {
    if(error instanceof AccountQueryError)return res.status(400).json({success:false,message:error.message});
    console.error("Error fetching accounts:", error);
    res
      .status(500)
      .json({ success: false, message: "Failed to load accounts" });
  }
};

export const getAccountFilterOptions = async (req,res) => {
  try {
    const {model,id,label,args}=buildAccountFilterOptions(req.query,getTenantFilter(req));
    const rows=await prisma[model].findMany(args);
    return res.json({success:true,data:rows.slice(0,50).map(row=>({id:row[id],label:row[label]})),hasMore:rows.length>50});
  } catch(error) {
    if(error instanceof AccountQueryError)return res.status(400).json({success:false,message:error.message});
    console.error("Error fetching account filter options:",error);
    return res.status(500).json({success:false,message:"Failed to fetch account filter options"});
  }
};

// GET /api/accounts/:id
// Fetches a single account by ID (useful for the "View" action)
export const getAccountById = async (req, res) => {
  try {
    const {id}=req.params;
    const account=await prisma.account.findUnique({
      where:{account_id:id,...getTenantFilter(req)},
      include:{
        owner:{select:{user_name:true,user_email:true,tenant_fk:true}},
        industry:{select:{industry_name:true,tenant_fk:true}},
        account_billing_address:true,account_shipping_address:true,
      },
    });
    if(!account||account.account_deleted_at)return res.status(404).json({success:false,message:"Account not found"});
    // Parent account determines relation tenant, even for platform administrators.
    const tenant_fk=account.tenant_fk;
    const canViewContacts=canDoAction(req.user,"CONTACTS","VIEW");
    const canViewOpportunities=canDoAction(req.user,"OPPORTUNITIES","VIEW");
    const [contacts,children,opportunities]=await Promise.all([
      canViewContacts?prisma.contact.findMany({where:{tenant_fk,contact_account_fk:id,contact_deleted_at:null}}):Promise.resolve(undefined),
      prisma.account.findMany({where:{tenant_fk,account_parent_fk:id,account_deleted_at:null},select:{account_id:true,account_name:true,account_code:true,account_account_status:true},orderBy:{account_name:"asc"}}),
      canViewOpportunities?prisma.opportunity.findMany({where:{tenant_fk,opportunity_account_fk:id},select:{opportunity_id:true,opportunity_name:true,opportunity_stage:true,opportunity_close_date:true},orderBy:{opportunity_created_at:"desc"}}):Promise.resolve(undefined),
    ]);
    const owner=account.owner?.tenant_fk===tenant_fk?{user_name:account.owner.user_name,user_email:account.owner.user_email}:null;
    const industry=account.industry?.tenant_fk===tenant_fk?{industry_name:account.industry.industry_name}:null;
    res.status(200).json({success:true,data:{
      ...account,owner,industry,account_children:children,
      ...(canViewContacts?{account_contacts:contacts}:{}),
      ...(canViewOpportunities?{opportunities}:{}),
      account_industry:industry?.industry_name||"",
      account_city:account.account_city||account.account_billing_address?.[0]?.billing_city||"",
      account_country:account.account_country||account.account_billing_address?.[0]?.billing_country||"",
    }});
  }catch(error){
    console.error("Error fetching account:",error);
    return res.status(500).json({success:false,message:"Failed to load account"});
  }
};

// POST /api/accounts
// Creates a new account (useful for the "Add Account" action)
export const createAccount = async (req, res) => {
  try {
    const {
      account_name,
      account_owner_fk,
      account_industry,
      account_employees_size,
      account_city,
      account_website,
      account_type,
      account_phone,
      account_email,
      account_country,
      account_description,
      account_account_status,
      account_annual_revenue,

      // Billing
      billing_street,
      billing_city,
      billing_state,
      billing_zip,
      billing_country,

      // Shipping
      shipping_street,
      shipping_city,
      shipping_state,
      shipping_zip,
      shipping_country,
    } = req.body;

    if (!account_name) {
      return res.status(400).json({
        success: false,
        message: "Account name are required",
      });
    }

    // if (account_type === "") {
    //   account_type = "";
    // }

    // Resolve tenant: client users always use their own tenant; superadmin may specify one
    let tenantId = req.user.tenantFk;
    if (req.user.role === "SUPER_ADMIN" && req.body.tenant_fk) {
      tenantId = req.body.tenant_fk;
    }
    if (!tenantId) {
      return res.status(400).json({
        success: false,
        message: "No tenant context. Client users are auto-assigned; superadmin must provide tenant_fk.",
      });
    }

    const lastAccount = await prisma.account.findFirst({
      where: { tenant_fk: tenantId },
      orderBy: { account_created_at: "desc" },
      select: { account_code: true },
    });
    let newCodeNumber = 1;
    if (lastAccount && lastAccount.account_code) {
      const lastNumber = parseInt(lastAccount.account_code.split("-")[1], 10);
      if (!isNaN(lastNumber)) {
        newCodeNumber = lastNumber + 1;
      }
    }
    const generatedCode = `ACC-${String(newCodeNumber).padStart(6, "0")}`;

    const billingData =
      billing_street ||
      billing_city ||
      billing_state ||
      billing_zip ||
      billing_country
        ? {
            create: {
              billing_street,
              billing_city,
              billing_state,
              billing_zip,
              billing_country,
            },
          }
        : undefined;

    const shippingData =
      shipping_street ||
      shipping_city ||
      shipping_state ||
      shipping_zip ||
      shipping_country
        ? {
            create: {
              shipping_street,
              shipping_city,
              shipping_state,
              shipping_zip,
              shipping_country,
            },
          }
        : undefined;

    const industry = await findOrCreateIndustry(
      prisma,
      tenantId,
      account_industry,
    );
    const industryId = industry?.industry_id || null;

    // Owner is required by the schema; default to the signed-in user so the
    // "New account" form works when a user forgets to pick one.
    const resolvedOwnerId = account_owner_fk || req.user.id;

    const newAccount = await prisma.account.create({
      data: {
        tenant_fk: tenantId,
        account_code: generatedCode,
        account_name,
        account_owner_fk: resolvedOwnerId,
        account_type: normalizeAccountType(account_type),
        account_phone,
        account_email,
        account_city: account_city || billing_city || "",
        account_country: account_country || billing_country || "",
        account_industry_fk: industryId,
        account_description,
        account_account_status,
        account_website,
        account_employees_size: account_employees_size
          ? Number(account_employees_size)
          : null,
        account_annual_revenue: account_annual_revenue
          ? parseFloat(account_annual_revenue)
          : null,
        account_billing_address: billingData,
        account_shipping_address: shippingData,
      },
    });

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      data: { ...newAccount, account_industry: account_industry || "" },
    });
  } catch (error) {
    console.error("Error creating account:", error);
    res
      .status(500)
      .json({ success: false, message: "Server Error", error: error.message });
  }
};

// PUT /api/accounts/:id
// Updates an existing account (useful for the "Edit" action)
export const updateAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      account_name,
      account_owner_fk,
      account_industry,
      account_employees_size,
      account_city,
      account_website,
      account_type,
      account_phone,
      account_email,
      account_country,
      account_description,
      account_account_status,
      account_annual_revenue,
      account_parent_fk,
      billing_street,
      billing_city,
      billing_state,
      billing_zip,
      billing_country,
      shipping_street,
      shipping_city,
      shipping_state,
      shipping_zip,
      shipping_country,
    } = req.body;

    const dataToUpdate = {};

    if (account_name !== undefined) dataToUpdate.account_name = account_name;
    
    if (account_owner_fk) {
      dataToUpdate.owner = { connect: { user_id: account_owner_fk } };
    }

    if (account_employees_size !== undefined) {
      dataToUpdate.account_employees_size = account_employees_size === "" || account_employees_size == null ? null : Number(account_employees_size);
    }
    
    if (account_annual_revenue !== undefined) {
      dataToUpdate.account_annual_revenue = account_annual_revenue === "" || account_annual_revenue == null ? null : parseFloat(account_annual_revenue);
    }

    if (account_city !== undefined || billing_city !== undefined) {
      dataToUpdate.account_city = account_city || billing_city || "";
    }
    if (account_website !== undefined) dataToUpdate.account_website = account_website;
    if (account_type !== undefined) dataToUpdate.account_type = normalizeAccountType(account_type);
    if (account_phone !== undefined) dataToUpdate.account_phone = account_phone;
    if (account_email !== undefined) dataToUpdate.account_email = account_email;
    if (account_country !== undefined || billing_country !== undefined) {
      dataToUpdate.account_country = account_country || billing_country || "";
    }
    if (account_description !== undefined) dataToUpdate.account_description = account_description;
    if (account_account_status !== undefined) dataToUpdate.account_account_status = account_account_status;

    if (account_parent_fk !== undefined) {
      if (account_parent_fk === null || account_parent_fk === "") {
        dataToUpdate.account_parent = { disconnect: true };
      } else {
        dataToUpdate.account_parent = { connect: { account_id: account_parent_fk } };
      }
    }

    if (account_industry) {
      let tenantId = req.user.tenantFk;
      if (!tenantId) {
        const account = await prisma.account.findFirst({
          where: { account_id: id },
          select: { tenant_fk: true },
        });
        tenantId = account?.tenant_fk;
      }
      const industry = await findOrCreateIndustry(
        prisma,
        tenantId,
        account_industry,
      );
      if (industry) {
        dataToUpdate.industry = { connect: { industry_id: industry.industry_id } };
      }
    } else if (account_industry === "") {
      dataToUpdate.industry = { disconnect: true };
    }

    if (
      billing_street !== undefined ||
      billing_city !== undefined ||
      billing_state !== undefined ||
      billing_zip !== undefined ||
      billing_country !== undefined
    ) {
      const hasBilling = billing_street || billing_city || billing_state || billing_zip || billing_country;
      dataToUpdate.account_billing_address = hasBilling
        ? {
            deleteMany: {},
            create: {
              billing_street,
              billing_city,
              billing_state,
              billing_zip,
              billing_country,
            },
          }
        : { deleteMany: {} };
    }

    if (
      shipping_street !== undefined ||
      shipping_city !== undefined ||
      shipping_state !== undefined ||
      shipping_zip !== undefined ||
      shipping_country !== undefined
    ) {
      const hasShipping = shipping_street || shipping_city || shipping_state || shipping_zip || shipping_country;
      dataToUpdate.account_shipping_address = hasShipping
        ? {
            deleteMany: {},
            create: {
              shipping_street,
              shipping_city,
              shipping_state,
              shipping_zip,
              shipping_country,
            },
          }
        : { deleteMany: {} };
    }

    const updatedAccount = await prisma.account.update({
      where: { account_id: id, ...getTenantFilter(req) },
      data: dataToUpdate,
    });

    res.status(200).json({
      success: true,
      message: "Account updated successfully",
      data: updatedAccount,
    });
  } catch (error) {
    console.error("Error updating account:", error);
    if (error.code === "P2025") {
      return res
        .status(404)
        .json({ success: false, message: "Account not found" });
    }
    res
      .status(500)
      .json({ success: false, message: "Server Error", error: error.message });
  }
};

// DELETE /api/accounts
// Deletes multiple accounts (useful when selecting rows via checkboxes and hitting a delete button)
export const deleteAccounts = async (req, res) => {
  try {
    const { ids } = req.body || {};

    if (!Array.isArray(ids) || ids.length === 0 || ids.length > 1000 || ids.some(id=>typeof id!=="string"||!id.trim()||id.length>191)) {
      return res.status(400).json({
        success: false,
        message: "Please provide an array of account IDs to delete",
      });
    }

    // Soft delete approach based on your schema having account_deleted_at
    const deleted=await prisma.account.updateMany({
      where: {
        account_id: { in: [...new Set(ids)] },
        ...getTenantFilter(req),
        account_deleted_at:null,
      },
      data: {
        account_deleted_at: new Date(),
      },
    });

    res.status(200).json({
      success: true,
      deletedCount:deleted.count,
      message: `${deleted.count} accounts deleted successfully`,
    });
  } catch (error) {
    console.error("Error deleting accounts:", error);
    res
      .status(500)
      .json({ success: false, message: "Server Error", error: error.message });
  }
};

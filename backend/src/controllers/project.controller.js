import { prisma } from "../lib/prisma.js";
import prismaClientPackage from "@prisma/client";
import { getTenantFilter } from "../middleware/auth.middleware.js";
import { buildProjectListQuery, ProjectQueryError } from "../lib/projectListQuery.js";
import { loadProjectContext } from "../lib/projectContext.js";

// Prisma's generated enums are CommonJS exports; a default import resolves them
// reliably in ESM, named imports only work once the client has been generated.
const { type: projectType, Status: projectStatus } = prismaClientPackage;

// GET /api/projects/enums
export const getProjectEnums = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      data: {
        types: Object.values(projectType),
        statuses: Object.values(projectStatus)
      }
    });
  } catch (error) {
    console.error("Error fetching project enums:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

// GET /api/projects
export const getProjects = async (req, res) => {
  try {
    const tenantScope=getTenantFilter(req);
    const {page,limit:take,skip,where,orderBy,context}=buildProjectListQuery(req.query,tenantScope);

    const [projects, totalRecords] = await Promise.all([
      prisma.project.findMany({
        where,
        skip,
        take,
        orderBy,
      }),
      prisma.project.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: await loadProjectContext(prisma,projects,req.user,tenantScope,{context}),
      pagination: {
        totalRecords,
        currentPage: Number(page),
        totalPages: Math.ceil(totalRecords / take),
      },
    });
  } catch (error) {
    if(error instanceof ProjectQueryError)return res.status(400).json({success:false,message:error.message});
    console.error("Error fetching projects:", error);
    res.status(500).json({ success: false, message: "Failed to load projects" });
  }
};

// POST /api/projects
export const createProject = async (req, res) => {
  try {
    const { project_name, project_location, project_date, project_type, project_is_active } = req.body;

    if (!project_location) {
      return res.status(400).json({ success: false, message: "Location is required" });
    }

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

    const dataToSave = { tenant_fk: tenantId, project_location };

    if (project_name) dataToSave.project_name = project_name;
    if (project_type) dataToSave.project_type = project_type;
    if (project_is_active) dataToSave.project_is_active = project_is_active;
    if (project_date) dataToSave.project_date = new Date(project_date);

    const newProject = await prisma.project.create({
      data: dataToSave
    });

    res.status(201).json({ success: true, message: "Project created", data: newProject });
  } catch (error) {
    console.error("Error creating project:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

// GET /api/projects/:id
export const getProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    const project = await prisma.project.findUnique({
      where: { project_id: id, ...getTenantFilter(req), project_deleted_at:null },
    });

    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    res.status(200).json({ success: true, data: project });
  } catch (error) {
    console.error("Error fetching project:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

// PUT /api/projects/:id
export const updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { project_name, project_location, project_date, project_type, project_is_active } = req.body;

    const dataToSave = {};

    if (project_name !== undefined) dataToSave.project_name = project_name;
    if (project_location !== undefined) dataToSave.project_location = project_location;
    if (project_type !== undefined) dataToSave.project_type = project_type;
    if (project_is_active !== undefined) dataToSave.project_is_active = project_is_active;
    if (project_date !== undefined) dataToSave.project_date = project_date ? new Date(project_date) : null;

    const updatedProject = await prisma.project.update({
      where: { project_id: id, ...getTenantFilter(req), project_deleted_at:null },
      data: dataToSave
    });

    res.status(200).json({ success: true, message: "Project updated", data: updatedProject });
  } catch (error) {
    if(error?.code==="P2025")return res.status(404).json({success:false,message:"Project not found"});
    console.error("Error updating project:", error);
    res.status(500).json({ success: false, message: "Failed to update project" });
  }
};

// POST /api/projects/delete (legacy route)
export const deleteProjects = async (req, res) => {
  try {
    const { ids } = req.body || {};

    if (!Array.isArray(ids) || ids.length === 0 || ids.length > 1000 || ids.some(id=>typeof id!=="string"||!id.trim()||id.length>191)) {
      return res.status(400).json({ success: false, message: "Please provide an array of project IDs" });
    }

    const deleted=await prisma.project.updateMany({
      where: { project_id: { in: [...new Set(ids)] }, ...getTenantFilter(req), project_deleted_at:null },
      data: { project_deleted_at: new Date() },
    });

    res.status(200).json({ success: true, deletedCount:deleted.count, message: `${deleted.count} projects deleted successfully` });
  } catch (error) {
    console.error("Error deleting projects:", error);
    res.status(500).json({ success: false, message: "Failed to delete projects" });
  }
};

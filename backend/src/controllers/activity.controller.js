import { prisma } from "../lib/prisma.js";
import { canDoAction } from "../lib/modules.js";
import { isEmployee } from "../lib/roles.js";
import { getTenantFilter } from "../middleware/auth.middleware.js";

const ENTITIES = {
  account: { module: "ACCOUNTS", key: "account_id", deleted: "account_deleted_at", contactKey: "contact_account_fk" },
  opportunity: { module: "OPPORTUNITIES", key: "opportunity_id" },
  project: { module: "PROJECTS", key: "project_id", deleted: "project_deleted_at", contactKey: "contact_project_fk" },
  campaign: { module: "CAMPAIGNS", key: "campaign_id", deleted: "campaign_deleted_at", contactKey: "contact_campaign_fk" },
};

export const getActivity = async (req, res) => {
  try {
    const { entity, id } = req.query;
    if (typeof entity !== "string" || !Object.hasOwn(ENTITIES,entity) || typeof id !== "string" || !id.trim() || id.length > 191) {
      return res.status(400).json({success:false,message:"Provide a valid entity and id."});
    }
    const spec=ENTITIES[entity];
    if (!canDoAction(req.user,spec.module,"VIEW")) {
      return res.status(403).json({success:false,code:"ACTION_ACCESS_DENIED",message:"You do not have view access to this module."});
    }
    const callsAllowed=canDoAction(req.user,"CONTACTS","VIEW");
    const tasksAllowed=canDoAction(req.user,"TASKS","VIEW");
    const parent=await prisma[entity].findFirst({
      where:{...getTenantFilter(req),[spec.key]:id,...(spec.deleted?{[spec.deleted]:null}:{})},
      select:{tenant_fk:true,...(entity==="opportunity"?{opportunity_contact_fk:true}:{})}
    });
    if(!parent)return res.status(404).json({success:false,message:"Record not found"});
    // Preserve Opportunities' existing stricter contact VIEW requirement.
    if((entity==="opportunity"&&!callsAllowed)||(!callsAllowed&&!tasksAllowed))return res.status(403).json({success:false,code:"ACTION_ACCESS_DENIED",message:"You do not have access to related activity."});
    if(entity==="opportunity"&&!parent.opportunity_contact_fk)return res.status(200).json({success:true,data:[]});
    // Even platform administrators must stay within this parent's tenant.
    // Relation filters avoid an unbounded intermediate list of contact IDs.
    const tenantFilter={tenant_fk:parent.tenant_fk};
    const contactWhere={...tenantFilter,contact_deleted_at:null,...(entity==="opportunity"?{contact_id:parent.opportunity_contact_fk}:{[spec.contactKey]:id})};
    const employeeScope=isEmployee(req.user)?{task_user_fk:req.user.id}:{};
    const [calls, tasks] = await Promise.all([
      callsAllowed ? prisma.call.findMany({
        where: {
          contact: { is: contactWhere },
          call_deleted_at: null,
          ...tenantFilter,
        },
        orderBy: { call_created_at: "desc" },
        take: 50,
        select: {
          call_id: true,
          call_subject: true,
          call_description: true,
          call_created_at: true,
          user: { select: { user_name: true,tenant_fk:true,user_deleted_at:true } },
          contact: { select: { contact_firstname: true, contact_lastname: true } },
        },
      }) : Promise.resolve([]),
      tasksAllowed ? prisma.task.findMany({
        where: {
          contact: { is: contactWhere },
          ...employeeScope,
          task_deleted_at: null,
          ...tenantFilter,
        },
        orderBy: { task_created_at: "desc" },
        take: 50,
        select: {
          task_id: true,
          task_subject: true,
          task_status: true,
          task_progress: true,
          task_created_at: true,
          user: { select: { user_name: true,tenant_fk:true,user_deleted_at:true } },
          ...(callsAllowed?{contact:{select:{contact_firstname:true,contact_lastname:true}}}:{}),
        },
      }) : Promise.resolve([]),
    ]);

    const visibleName=user=>user?.tenant_fk===parent.tenant_fk&&!user.user_deleted_at?user.user_name:null;
    const items = [
      ...calls.map((call) => ({
        type: "call",
        id: call.call_id,
        title: call.call_subject || "Call",
        description: call.call_description || "",
        status: null,
        progress: null,
        created_at: call.call_created_at,
        user: visibleName(call.user),
        contact: [call.contact?.contact_firstname, call.contact?.contact_lastname]
          .filter(Boolean)
          .join(" "),
      })),
      ...tasks.map((task) => ({
        type: "task",
        id: task.task_id,
        title: task.task_subject || "Task",
        description: "",
        status: task.task_status,
        progress: task.task_progress,
        created_at: task.task_created_at,
        user: visibleName(task.user),
        contact: callsAllowed?[task.contact?.contact_firstname, task.contact?.contact_lastname]
          .filter(Boolean)
          .join(" "):"",
      })),
    ]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 50);

    res.status(200).json({ success: true, data: items });
  } catch (error) {
    console.error("Error fetching activity:", error);
    res.status(500).json({ success: false, message: "Failed to load activity" });
  }
};

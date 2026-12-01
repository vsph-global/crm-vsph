import { isTaskPriority, isTaskStatus } from "./tasks.js";

const groups = ["overdue", "today", "upcoming", "unscheduled", "completed"];
const sorts = {
  due_asc: [{ task_due_date: { sort: "asc", nulls: "last" } }],
  due_desc: [{ task_due_date: { sort: "desc", nulls: "last" } }],
  created_desc: [{ task_created_at: "desc" }],
  created_asc: [{ task_created_at: "asc" }],
  subject_asc: [{ task_subject: "asc" }],
};
const active = { task_status: { not: "COMPLETED" } };
const and = (...clauses) => ({ AND: clauses });

export function taskWorkspaceQuery(query, tenantWhere, actor, employee, now = new Date()) {
  const read = (key, fallback = "", max = 200) => {
    const value = query[key] ?? fallback;
    if (typeof value !== "string" || value.length > max) throw new Error("Invalid " + key + ".");
    return value.trim();
  };
  const integer = (key, fallback, max) => {
    const value = read(key, String(fallback), 8);
    if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > max) throw new Error("Invalid " + key + ".");
    return Number(value);
  };
  const page = integer("page", 1, 10000);
  const take = integer("limit", 20, 100);
  const scope = read("scope", "all");
  const status = read("status"), priority = read("priority"), deadline = read("deadline");
  const sort = read("sort", "due_asc");
  if (!["all", "mine"].includes(scope)) throw new Error("Invalid scope.");
  if (status && !isTaskStatus(status)) throw new Error("Invalid status.");
  if (priority && !isTaskPriority(priority)) throw new Error("Invalid priority.");
  if (deadline && !groups.includes(deadline)) throw new Error("Invalid deadline.");
  if (!Object.hasOwn(sorts, sort)) throw new Error("Invalid sort.");
  const start = new Date(read("day_start", "", 30));
  const end = new Date(read("day_end", "", 30));
  const duration = end - start;
  if (!Number.isFinite(duration) || duration < 23 * 3600000 || duration > 25 * 3600000 || now < start || now >= end) {
    throw new Error("Invalid local day boundaries. Refresh the workspace.");
  }
  const assigned = read("assigned_to") || read("user_id");
  const contact = read("contact_id"), call = read("call_id"), search = read("search");
  const filters = [{ ...tenantWhere, task_deleted_at: null }];
  if (employee || scope === "mine") filters.push({ task_user_fk: actor });
  else if (assigned) filters.push({ task_user_fk: assigned === "__unassigned__" ? null : assigned });
  if (contact) filters.push({ task_contact_fk: contact });
  if (call) filters.push({ task_call_fk: call });
  if (status) filters.push({ task_status: status });
  if (priority) filters.push({ task_priority: priority });
  if (search) filters.push({ OR: [{ task_subject: { contains: search } }, { task_description: { contains: search } }] });
  const byDeadline = {
    overdue: and(active, { task_due_date: { lt: now } }),
    today: and(active, { task_due_date: { gte: now, lt: end } }),
    upcoming: and(active, { task_due_date: { gte: end } }),
    unscheduled: and(active, { task_due_date: null }),
    completed: { task_status: "COMPLETED" },
  };
  if (deadline) filters.push(byDeadline[deadline]);
  const where = and(...filters);
  return {
    where, page, take, skip: (page - 1) * take,
    orderBy: [...sorts[sort], { task_id: "asc" }],
    summary: {
      active: and(where, active),
      dueToday: and(where, active, { task_due_date: { gte: start, lt: end } }),
      overdue: and(where, byDeadline.overdue),
      completedToday: and(where, { task_status: "COMPLETED", task_completed_at: { gte: start, lt: end } }),
    },
    asOf: now.toISOString(),
    dayEnd: end.toISOString(),
  };
}

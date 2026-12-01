export const TASK_GROUPS = [
  ["overdue", "Overdue"], ["today", "Today"], ["upcoming", "Upcoming"],
  ["unscheduled", "No due date"], ["completed", "Completed"],
];
export function dayBounds(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return { day_start: start.toISOString(), day_end: end.toISOString() };
}
export function taskGroup(task, asOf, dayEnd) {
  if (task.task_status === "COMPLETED") return "completed";
  if (!task.task_due_date) return "unscheduled";
  const due = Date.parse(task.task_due_date);
  if (!Number.isFinite(due)) return "unscheduled";
  if (due < Date.parse(asOf)) return "overdue";
  return due < Date.parse(dayEnd) ? "today" : "upcoming";
}
export const taskLabel = value => value ? value.toLowerCase().replaceAll("_", " ").replace(/^./, c => c.toUpperCase()) : "Not set";
export function taskEditable(role, actor, task) {
  if (role === "EMPLOYEE") return Boolean(actor && task.task_user_fk === actor);
  if (role === "ORG_ADMIN") return !task.task_user_fk || Boolean(task.user?.user_role && !task.user.user_is_tenant_owner && !["ADMIN", "SUPER_ADMIN"].includes(task.user.user_role));
  return ["ORG_SUPER_ADMIN", "PLATFORM_SUPERADMIN"].includes(role);
}
export function canComplete(role, actor, task) {
  return taskEditable(role, actor, task) && task.task_status !== "COMPLETED" &&
    (task.task_target==null||(task.task_quantity??0)>=task.task_target) &&
    (role !== "EMPLOYEE" || ["TODO", "IN_PROGRESS"].includes(task.task_status));
}
export const safeTaskCell = value => /^[\s\uFEFF]*[=+\-@\t\r\n]/.test(String(value ?? "")) ? "'" + value : value;
export function dueLabel(value) {
  if (!value || !Number.isFinite(Date.parse(value))) return "No due date";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export const TASK_STATUSES = ["TODO", "IN_PROGRESS", "BLOCKED", "COMPLETED"];
const employeeMoves = {
  TODO: ["IN_PROGRESS", "BLOCKED", "COMPLETED"],
  IN_PROGRESS: ["TODO", "BLOCKED", "COMPLETED"],
  BLOCKED: ["TODO", "IN_PROGRESS"],
  COMPLETED: ["IN_PROGRESS"],
};
export function taskMoves(role, actor, task, editGrant = true, quantity = task.task_quantity) {
  if (!editGrant || !taskEditable(role, actor, task)) return [];
  return (role === "EMPLOYEE" ? employeeMoves[task.task_status] || [] : TASK_STATUSES)
    .filter(status => status !== task.task_status && (status!=="COMPLETED"||task.task_target==null||Number(quantity)>=task.task_target));
}
export function taskMovePayload(status,task) {
  return status === "COMPLETED" && task?.task_target==null ? { task_status: status, task_progress: 100 } : { task_status: status };
}
export function laneQuery(filters, scope, assigned, status, page, limit, bounds = dayBounds()) {
  if (filters.status && filters.status !== status) return null;
  const query = new URLSearchParams({ workspace: "1", scope, ...bounds, ...filters, status, page: String(page), limit: String(limit) });
  if (assigned && scope === "all") query.set("assigned_to", assigned);
  return query.toString();
}
export function mayRescheduleTask(role, actor, task, editGrant) {
  return Boolean(editGrant && role === "EMPLOYEE" && actor && task.task_user_fk === actor &&
    task.task_assigned_by_fk === actor && task.task_status !== "COMPLETED");
}

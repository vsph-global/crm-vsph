import test from "node:test";
import assert from "node:assert/strict";
import { taskWorkspaceQuery } from "../src/lib/taskWorkspace.js";

const now = new Date("2026-12-01T10:00:00Z");
const q = { day_start: "2026-11-30T18:30:00Z", day_end: "2026-12-01T18:30:00Z" };
const plan = (extra = {}, employee = true) => taskWorkspaceQuery({ ...q, ...extra }, { tenant_fk: "a" }, "me", employee, now);

test("employee workspace cannot expand scope or override tenant; stable pagination", () => {
  const result = plan({ assigned_to: "other", tenant_fk: "b", page: "2", limit: "5" });
  assert.deepEqual(result.where.AND.slice(0, 2), [{ tenant_fk: "a", task_deleted_at: null }, { task_user_fk: "me" }]);
  assert.equal(result.skip, 5);
  assert.deepEqual(result.orderBy.at(-1), { task_id: "asc" });
  assert.equal(result.summary.active.AND[0], result.where);
});
test("manager scope and combined filters remain conjunctive", () => {
  const result = plan({ assigned_to: "other", priority: "HIGH", status: "TODO", search: "alpha", deadline: "overdue" }, false);
  assert.deepEqual(result.where.AND[1], { task_user_fk: "other" });
  assert.ok(result.where.AND.some(x => x.task_priority === "HIGH"));
  assert.deepEqual(result.where.AND.at(-1).AND[1], { task_due_date: { lt: now } });
  assert.deepEqual(plan({ scope: "mine", assigned_to: "other" }, false).where.AND[1], { task_user_fk: "me" });
});
test("reject malformed, unbounded and ambiguous workspace queries", () => {
  for (const extra of [{limit:"101"},{page:"0"},{page:"1.5"},{sort:"__proto__"},{status:["TODO"]},{priority:"URGENT"},{deadline:"bad"},{day_end:"bad"},{search:"x".repeat(201)}]) assert.throws(() => plan(extra));
});
test("today excludes overdue in grouping but includes overdue today in summary", () => {
  const result = plan({deadline:"today"});
  assert.deepEqual(result.where.AND.at(-1).AND[1], { task_due_date: { gte: now, lt: new Date(q.day_end) } });
  assert.deepEqual(result.summary.dueToday.AND[2], { task_due_date: { gte: new Date(q.day_start), lt: new Date(q.day_end) } });
});

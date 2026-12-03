import test from "node:test";
import assert from "node:assert/strict";
import { withMembership, withMembershipConflictRetry, requireInvitationIssuer, revokePendingInvitations } from "../src/lib/membershipWrites.js";

test("membership writes lock the tenant before the callback and propagate transaction failure", async () => {
  const calls = [];
  const tx = { $queryRaw: async (parts, tenant) => { calls.push(["lock", tenant]); assert.match(parts.join(""), /FOR UPDATE/); return [{tenant_id:tenant}]; } };
  const db = { $transaction: async work => work(tx) };
  await assert.rejects(withMembership(db,"tenant",async locked=>{assert.equal(locked,tx);calls.push(["write"]);throw Error("rollback");}),/rollback/);
  assert.deepEqual(calls,[["lock","tenant"],["write"]]);
  tx.$queryRaw = async () => [];
  await assert.rejects(withMembership(db,"missing",()=>assert.fail("must not write")),error=>error.status===404);
});

test("issuer authorization and pending revocation are scoped to the locked tenant", async () => {
  const tx={user:{findFirst:async ({where})=>{assert.equal(where.tenant_fk,"tenant");assert.equal(where.user_status,true);assert.equal(where.user_deleted_at,null);return {user_is_tenant_owner:false};}},invitation:{updateMany:async args=>args}};
  await requireInvitationIssuer(tx,"tenant","admin","USER");
  await assert.rejects(requireInvitationIssuer(tx,"tenant","admin","ADMIN"),e=>e.status===403);
  assert.deepEqual(await revokePendingInvitations(tx,"tenant"," Person@Example.test "),{where:{tenant_fk:"tenant",invitation_email:"person@example.test",invitation_status:"PENDING"},data:{invitation_status:"REVOKED"}});
});


test("invitation conflict retry starts a fresh locked transaction and returns only committed result", async () => {
  const calls = [];
  let attempts = 0;
  const conflict = Object.assign(new Error("Transaction aborted"), { code: "P2034" });
  const db = { $transaction: async work => {
    const attempt = ++attempts;
    const tx = { $queryRaw: async (parts, tenant) => {
      assert.match(parts.join(""), /FOR UPDATE/);
      calls.push(["lock", attempt, tenant]);
      return [{ tenant_id: tenant }];
    } };
    const value = await work(tx);
    if (attempt === 1) throw conflict; // Simulate a conflict reported at commit.
    return value;
  } };
  const result = await withMembershipConflictRetry(db, "tenant", async () => {
    calls.push(["write", attempts]);
    return { attempt: attempts };
  });
  assert.deepEqual(result, { attempt: 2 });
  assert.deepEqual(calls, [["lock", 1, "tenant"], ["write", 1], ["lock", 2, "tenant"], ["write", 2]]);
});

test("invitation conflict retry is bounded and preserves the original error", async () => {
  const conflict = Object.assign(new Error("Still deadlocked"), { code: "P2034" });
  let attempts = 0;
  const db = { $transaction: async work => {
    attempts++;
    return work({ $queryRaw: async () => [{ tenant_id: "tenant" }] });
  } };
  await assert.rejects(withMembershipConflictRetry(db, "tenant", async () => { throw conflict; }), error => error === conflict);
  assert.equal(attempts, 4);
});

test("invitation conflict retry does not retry business errors or uncertain connection failures", async () => {
  for (const error of [
    Object.assign(new Error("Forbidden"), { status: 403 }),
    Object.assign(new Error("Connection lost"), { code: "P1017" }),
    Object.assign(new Error("Unique conflict"), { code: "P2002" }),
    new Error("Unexpected error"),
  ]) {
    let attempts = 0;
    const db = { $transaction: async work => {
      attempts++;
      return work({ $queryRaw: async () => [{ tenant_id: "tenant" }] });
    } };
    await assert.rejects(withMembershipConflictRetry(db, "tenant", async () => { throw error; }), actual => actual === error);
    assert.equal(attempts, 1);
  }
});

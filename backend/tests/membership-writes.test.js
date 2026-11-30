import test from "node:test";
import assert from "node:assert/strict";
import { withMembership, requireInvitationIssuer, revokePendingInvitations } from "../src/lib/membershipWrites.js";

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

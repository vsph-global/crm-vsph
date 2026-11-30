import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { prisma } from "../src/lib/prisma.js";
import { createInvitation, acceptInvitation, reissueInvitation } from "../src/services/invitation.service.js";
import { hashInvitationToken } from "../src/lib/onboarding.logic.js";
import { withMembership, revokePendingInvitations } from "../src/lib/membershipWrites.js";
const enabled = process.env.RUN_DB_TESTS === "1";

test("concurrent invitation replacements leave one pending token and only one activation", {skip:!enabled}, async () => {
  const stamp=randomUUID().slice(0,12);
  const tenant=await prisma.tenant.create({data:{tenant_name:"Synthetic membership",tenant_code:"INV"+stamp}});
  const tenantFk=tenant.tenant_id, email=stamp+"@example.test";
  try {
    const issuer=await prisma.user.create({data:{tenant_fk:tenantFk,user_name:"Synthetic owner",user_email:"owner."+email,user_role:"ADMIN",user_is_tenant_owner:true,user_status:true}});
    const options={tenantFk,email,role:"USER",invitedBy:issuer.user_id,reusePending:false};
    const results=await Promise.all([createInvitation(options),createInvitation(options),createInvitation(options)]);
    const pending=await prisma.invitation.findMany({where:{tenant_fk:tenantFk,invitation_email:email,invitation_status:"PENDING"}});
    assert.equal(pending.length,1);
    const winner=results.find(r=>hashInvitationToken(r.token)===pending[0].invitation_token_hash);
    assert.ok(winner);
    const attempts=await Promise.allSettled([acceptInvitation(winner.token,"Synthetic-password-1"),acceptInvitation(winner.token,"Synthetic-password-2")]);
    assert.equal(attempts.filter(r=>r.status==="fulfilled").length,1);
    assert.equal(await prisma.user.count({where:{tenant_fk:tenantFk,user_email:email}}),1);
    await assert.rejects(createInvitation(options),error=>error.status===409);
    const secondEmail="pending."+email;
    const next=await createInvitation({...options,email:secondEmail});
    await withMembership(prisma,tenantFk,async tx=>{
      await revokePendingInvitations(tx,tenantFk,secondEmail);
    });
    await assert.rejects(acceptInvitation(next.token,"Synthetic-password-3"),error=>error.status===400);
    assert.equal(await reissueInvitation({invitationId:next.invitation.invitation_id,tenantFk,invitedBy:issuer.user_id}),null);
  } finally {
    await prisma.invitation.deleteMany({where:{tenant_fk:tenantFk}});
    await prisma.user.deleteMany({where:{tenant_fk:tenantFk}});
    await prisma.tenant.delete({where:{tenant_id:tenantFk}});
    await prisma.$disconnect();
  }
});

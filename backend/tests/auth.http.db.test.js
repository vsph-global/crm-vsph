import test from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/server.js";
import { prisma } from "../src/lib/prisma.js";
import { hashPassword, isPasswordHash } from "../src/lib/passwords.js";
import { signSessionToken } from "../src/lib/session.js";

const runDbTests = process.env.RUN_DB_TESTS === "1";

process.env.AUTH_TOKEN_SECRET ||= "http-db-test-secret-key-32-characters-min";

const stamp = Date.now();
const email = (name) => `auth.${name}.${stamp}@example.test`;
const password = "Password123!";

const login = (base, emailAddress, supplied = password) =>
  fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: emailAddress, password: supplied }),
  });

const usersRequest = (base, headers) => fetch(`${base}/api/users`, { headers });

test("login, spoofing, expiry, revocation, tenant isolation and role boundaries", { skip: !runDbTests }, async () => {
  const tenantA = await prisma.tenant.create({
    data: {
      tenant_name: "Auth Test A",
      tenant_code: `ATA${stamp.toString(36)}`,
      tenant_sync_status: "TEST",
    },
  });
  const tenantB = await prisma.tenant.create({
    data: {
      tenant_name: "Auth Test B",
      tenant_code: `ATB${stamp.toString(36)}`,
      tenant_sync_status: "TEST",
    },
  });
  await prisma.organization_app_entitlement.createMany({
    data: [tenantA.tenant_id, tenantB.tenant_id].map((tenant_fk) => ({
      tenant_fk,
      app_code: "CRM",
      entitlement_status: "ACTIVE",
      last_synced_at: new Date(),
    })),
  });

  const adminA = await prisma.user.create({
    data: {
      user_name: "Admin A",
      user_email: email("admin-a"),
      user_password: await hashPassword(password),
      user_role: "ADMIN",
      user_is_tenant_owner: true,
      tenant_fk: tenantA.tenant_id,
    },
  });
  const userB = await prisma.user.create({
    data: {
      user_name: "User B",
      user_email: email("user-b"),
      user_password: await hashPassword(password),
      user_role: "SALES",
      tenant_fk: tenantB.tenant_id,
    },
  });
  const legacy = await prisma.user.create({
    data: {
      user_name: "Legacy A",
      user_email: email("legacy-a"),
      user_password: "legacy123",
      user_role: "SALES",
      tenant_fk: tenantA.tenant_id,
    },
  });
  const employee = await prisma.user.create({
    data: {
      user_name: "Employee A",
      user_email: email("employee-a"),
      user_password: await hashPassword(password),
      user_role: "SALES",
      user_module_access: "CONTACTS:VIEW",
      tenant_fk: tenantA.tenant_id,
    },
  });
  const platform = await prisma.user.create({
    data: {
      user_name: "Platform Admin",
      user_email: email("platform"),
      user_password: await hashPassword(password),
      user_role: "SUPER_ADMIN",
      tenant_fk: null,
    },
  });

  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    const response = await login(base, adminA.user_email);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.ok(body.token);
    const token = body.token;
    const auth = { Authorization: `Bearer ${token}` };

    // The signed token authenticates.
    const allowed = await usersRequest(base, auth);
    assert.equal(allowed.status, 200);

    // Tenant isolation: tenant A's admin never sees tenant B's user.
    const listed = await allowed.json();
    assert.equal(listed.data.some((row) => row.user_id === userB.user_id), false);
    assert.equal(listed.data.some((row) => row.user_id === adminA.user_id), true);

    // Inviting with every module selected must store a grant longer than the
    // old VARCHAR(191) default without failing.
    const allModules = ["CONTACTS", "ACCOUNTS", "OPPORTUNITIES", "PROJECTS", "CAMPAIGNS", "TASKS"];
    const invitedEmail = email("invited");
    const invite = await fetch(`${base}/api/organization/employees/invite`, {
      method: "POST",
      headers: { ...auth, "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Invited Employee",
        email: invitedEmail,
        role: "USER",
        department: "SALES",
        modules: allModules,
        permissions: Object.fromEntries(
          allModules.map((module) => [module, ["VIEW", "CREATE", "EDIT", "DELETE"]])
        ),
      }),
    });
    assert.equal(invite.status, 201);
    const invited = await prisma.user.findUnique({ where: { user_email: invitedEmail } });
    assert.ok(invited.user_module_access.length > 191);

    // Module permissions are enforced per module and per action.
    const employeeLogin = await login(base, employee.user_email);
    assert.equal(employeeLogin.status, 200);
    const employeeToken = (await employeeLogin.json()).token;
    const employeeAuth = { Authorization: `Bearer ${employeeToken}` };

    assert.equal((await fetch(`${base}/api/accounts`, { headers: employeeAuth })).status, 403);
    assert.equal((await fetch(`${base}/api/contacts`, { headers: employeeAuth })).status, 200);
    assert.equal(
      (
        await fetch(`${base}/api/contacts`, {
          method: "POST",
          headers: { ...employeeAuth, "Content-Type": "application/json" },
          body: JSON.stringify({}),
        })
      ).status,
      403
    );

    // Organization role: an employee receives only their own user row.
    const selfOnly = await (await usersRequest(base, employeeAuth)).json();
    assert.equal(selfOnly.data.length, 1);
    assert.equal(selfOnly.data[0].user_id, employee.user_id);

    // Platform superadmin boundary: client admins cannot reach /api/tenants.
    assert.equal((await fetch(`${base}/api/tenants`, { headers: auth })).status, 403);
    const platformLogin = await login(base, platform.user_email);
    assert.equal(platformLogin.status, 200);
    const platformToken = (await platformLogin.json()).token;
    assert.equal(
      (await fetch(`${base}/api/tenants`, { headers: { Authorization: `Bearer ${platformToken}` } })).status,
      200
    );

    // Exercise denied writes through the actual routes, not only the list guard.
    // Empty/invalid targets cannot send mail or provision an account.
    const json = (headers) => ({ ...headers, "Content-Type": "application/json" });
    const write = (method, path, headers, data = {}) =>
      fetch(`${base}${path}`, { method, headers: json(headers), body: JSON.stringify(data) });
    for (const headers of [auth, employeeAuth]) {
      assert.equal((await write("POST", "/api/tenants", headers)).status, 403);
      assert.equal((await write("POST", `/api/tenants/${tenantA.tenant_id}/users`, headers)).status, 403);
      assert.equal((await write("PUT", `/api/tenants/${tenantA.tenant_id}/users/${adminA.user_id}`, headers)).status, 403);
    }
    const platformAuth = { Authorization: `Bearer ${platformToken}` };
    const pendingBefore=await prisma.invitation.findFirst({where:{tenant_fk:tenantA.tenant_id,invitation_email:invitedEmail,invitation_status:"PENDING"}});
    assert.ok(pendingBefore);
    assert.equal((await write("PATCH",`/api/organization/employees/${invited.user_id}`,auth,{user_role:"SALES"})).status,200);
    assert.equal((await prisma.invitation.findUnique({where:{invitation_id:pendingBefore.invitation_id}})).invitation_status,"REVOKED");
    assert.equal((await write("PUT", `/api/tenants/${tenantA.tenant_id}/users/${userB.user_id}`, platformAuth)).status, 404);
    assert.equal((await write("PUT", `/api/tenants/${tenantA.tenant_id}/users/${adminA.user_id}`, platformAuth, { user_role: "SUPER_ADMIN" })).status, 400);
    assert.equal((await prisma.user.findUnique({ where: { user_id: adminA.user_id } })).user_role, "ADMIN");
    assert.equal((await prisma.user.findUnique({ where: { user_id: userB.user_id } })).tenant_fk, tenantB.tenant_id);

    // Credential and ownership regressions. No live transport: direct creation is not exercised here.
    const ownerPath = `/api/tenants/${tenantA.tenant_id}/users/${adminA.user_id}`;
    assert.equal((await write("PUT",ownerPath,platformAuth,{user_role:"USER"})).status,400);
    assert.equal((await write("PUT",ownerPath,platformAuth,{user_status:false})).status,400);
    assert.equal((await write("DELETE",ownerPath,platformAuth)).status,400);
    const safeUpdate = await write("PUT",ownerPath,platformAuth,{user_name:"Admin A"});
    assert.equal(safeUpdate.status,200);
    assert.equal(Object.hasOwn((await safeUpdate.json()).data,"user_password"),false);
    assert.equal((await write("POST","/api/invitations",employeeAuth,{})).status,403);
    assert.equal((await write("POST","/api/invitations/reissue",employeeAuth,{})).status,403);
    assert.equal((await write("POST","/api/invitations",auth,{email:adminA.user_email,role:"USER"})).status,409);
    assert.equal((await write("POST","/api/organization/employees/invite",auth,{email:adminA.user_email,role:"USER"})).status,409);
    assert.equal((await write("POST","/api/campaigns",auth,{campaign_name:"Denied owner",campaign_user_fk:userB.user_id})).status,400);
    assert.equal((await write("POST","/api/campaigns",platformAuth,{tenant_fk:tenantA.tenant_id,campaign_name:"Denied platform owner",campaign_user_fk:platform.user_id})).status,400);

    const campaign = await write("POST","/api/campaigns",auth,{campaign_name:"Synthetic security campaign",campaign_user_fk:employee.user_id});
    assert.equal(campaign.status,201);
    const campaignId = (await campaign.json()).data.campaign_id;
    assert.equal((await write("PUT",`/api/campaigns/${campaignId}`,auth,{campaign_name:"Denied update",campaign_user_fk:userB.user_id})).status,400);
    assert.equal((await write("PUT",`/api/campaigns/${campaignId}`,platformAuth,{campaign_name:"Denied platform update",campaign_user_fk:userB.user_id})).status,400);
    const unchangedCampaign=await prisma.campaign.findUnique({where:{campaign_id:campaignId}});
    assert.equal(unchangedCampaign.campaign_user_fk,employee.user_id);
    assert.equal((await write("PUT",`/api/campaigns/${campaignId}`,auth,{campaign_name:"Unassigned",campaign_user_fk:null})).status,200);

    // The actual direct-create endpoint must never return or email credentials.
    // Intercept every non-loopback fetch so no provider is contacted.
    const savedFetch=globalThis.fetch, savedResendKey=process.env.RESEND_API_KEY;
    const syntheticPassword="Synthetic-direct-password-123";
    const notifications=[];
    try{
      process.env.RESEND_API_KEY="synthetic-test-only";
      globalThis.fetch=async(url,options)=>{
        if(String(url).startsWith(base+"/"))return savedFetch(url,options);
        notifications.push({url:String(url),body:options?.body});
        return new Response("{}",{status:200});
      };
      const direct=await write("POST",`/api/tenants/${tenantA.tenant_id}/users`,platformAuth,{user_name:"Synthetic Direct",user_email:email("direct"),user_password:syntheticPassword,user_role:"USER"});
      assert.equal(direct.status,201);
      assert.equal(Object.hasOwn((await direct.json()).data,"user_password"),false);
      assert.equal(notifications.length,1);
      assert.equal(notifications[0].url,"https://api.resend.com/emails");
      assert.equal(notifications[0].body.includes(syntheticPassword),false);
      const directPath=`/api/tenants/${tenantB.tenant_id}/users`;
      const directAdmin=(name,status=true)=>({user_name:"Synthetic "+name,user_email:email(name),user_password:syntheticPassword,user_role:"ADMIN",user_status:status});
      assert.equal((await write("POST",directPath,platformAuth,directAdmin("inactive-owner",false))).status,400);
      assert.equal(await prisma.user.count({where:{tenant_fk:tenantB.tenant_id,user_role:"ADMIN"}}),0);
      const admins=await Promise.all([write("POST",directPath,platformAuth,directAdmin("first-admin")),write("POST",directPath,platformAuth,directAdmin("second-admin"))]);
      assert.deepEqual(admins.map(r=>r.status),[201,201]);
      assert.equal(await prisma.user.count({where:{tenant_fk:tenantB.tenant_id,user_is_tenant_owner:true,user_status:true}}),1);
      assert.equal(notifications.length,3);
    }finally{
      globalThis.fetch=savedFetch;
      if(savedResendKey===undefined)delete process.env.RESEND_API_KEY;else process.env.RESEND_API_KEY=savedResendKey;
    }

    // A client-supplied identity header is ignored.
    const spoofed = await usersRequest(base, { "x-user-id": adminA.user_id });
    assert.equal(spoofed.status, 401);

    const tampered = await usersRequest(base, { Authorization: `Bearer ${token}x` });
    assert.equal(tampered.status, 401);

    const expired = signSessionToken(adminA, Date.now() - 13 * 60 * 60 * 1000);
    assert.equal((await usersRequest(base, { Authorization: `Bearer ${expired}` })).status, 401);

    // Wrong password and an expired token both fail.
    assert.equal((await login(base, adminA.user_email, "wrong password")).status, 401);

    // Changing the password revokes tokens issued before the change.
    await prisma.user.update({
      where: { user_id: adminA.user_id },
      data: { user_password: await hashPassword("NewPassword123!") },
    });
    assert.equal((await usersRequest(base, auth)).status, 401);

    // A legacy plaintext row logs in once and is upgraded to a hash.
    const legacyLogin = await login(base, legacy.user_email, "legacy123");
    assert.equal(legacyLogin.status, 200);
    const migrated = await prisma.user.findUnique({ where: { user_id: legacy.user_id } });
    assert.ok(isPasswordHash(migrated.user_password));
    assert.notEqual(migrated.user_password, "legacy123");
  } finally {
    await new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections?.();
    });
    await prisma.campaign.deleteMany({where:{tenant_fk:{in:[tenantA.tenant_id,tenantB.tenant_id]}}});
    await prisma.invitation.deleteMany({ where: { tenant_fk: { in: [tenantA.tenant_id, tenantB.tenant_id] } } });
    await prisma.user.deleteMany({
      where: {
        OR: [
          { tenant_fk: { in: [tenantA.tenant_id, tenantB.tenant_id] } },
          { user_email: platform.user_email },
        ],
      },
    });
    await prisma.organization_app_entitlement.deleteMany({
      where: { tenant_fk: { in: [tenantA.tenant_id, tenantB.tenant_id] } },
    });
    await prisma.tenant.deleteMany({ where: { tenant_id: { in: [tenantA.tenant_id, tenantB.tenant_id] } } });
    await prisma.$disconnect();
  }
});

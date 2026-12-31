import test from "node:test";
import assert from "node:assert/strict";
import {randomBytes,createHash} from "node:crypto";
import {createServer} from "node:http";

// No production target or real external identity may be used by this suite.
const enabled=process.env.RUN_CRM_PORTAL_DB_TESTS==="1";
test("CRM portal code exchange enforces actual native tenant, role, modules, revocation and legacy login", {skip:!enabled}, async()=>{
  const {DATABASE_NAME:name,DATABASE_HOST:host}=process.env;
  assert.match(name,/^vsph_portal_test_[a-z0-9_]+$/);
  assert.equal(host,"127.0.0.1");
  const secret=randomBytes(32).toString("base64url"),password=randomBytes(24).toString("hex");
  process.env.AUTH_TOKEN_SECRET=randomBytes(32).toString("hex");
  process.env.ENFORCE_ENTITLEMENT="false"; // SSO must still fail closed; direct legacy behavior preserved.
  const {prisma}=await import("../src/lib/prisma.js"),{hashPassword}=await import("../src/lib/passwords.js");
  const {app}=await import("../src/server.js");
  const crm=app.listen(0,"127.0.0.1");await new Promise(resolve=>crm.once("listening",resolve));
  const origin="http://127.0.0.1:"+crm.address().port;
  let issuer,tenantA,tenantB,a,b,platform,contactA,contactB,broker;
  const pending=new Map(),sessions=new Map(),stamp=randomBytes(5).toString("hex");
  const hashes=await hashPassword(password);
  const entry=(subject,org,user,tenant)=>({subject,portal_organization:org,product_subject:user.user_id,product_organization:tenant.tenant_id});
  const token=()=>randomBytes(32).toString("base64url");
  const verifier=token(),challenge=createHash("sha256").update(verifier).digest("base64url");
  const response=(res,status,body)=>{res.writeHead(status,{"Content-Type":"application/json"});res.end(JSON.stringify(body))};
  const request=(path,init={})=>fetch(origin+path,init);
  const auth=t=>({Authorization:"Bearer "+t});
  const exchange=(code,org="11",proof=verifier,source=origin)=>request("/api/auth/portal/exchange",{
    method:"POST",headers:{"Content-Type":"application/json",Origin:source},body:JSON.stringify({code,code_verifier:proof,organization_id:org})
  });
  const issue=(link,{override={}}={})=>{const code=token();pending.set(code,{...link,...override});return code;};
  const legacy=async(user)=>request("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:user.user_email,password})});
  try{
    tenantA=await prisma.tenant.create({data:{tenant_name:"SSO Fixture Alpha",tenant_code:"SSOA"+stamp}});
    tenantB=await prisma.tenant.create({data:{tenant_name:"SSO Fixture Beta",tenant_code:"SSOB"+stamp}});
    await prisma.organization_app_entitlement.createMany({data:[tenantA,tenantB].map(t=>({tenant_fk:t.tenant_id,app_code:"CRM",entitlement_status:"ACTIVE"}))});
    const person=(suffix,tenant,role,modules)=>prisma.user.create({data:{user_name:"Fixture "+suffix,user_email:"sso."+suffix+"."+stamp+"@example.test",user_password:hashes,user_role:role,user_module_access:modules,tenant_fk:tenant?.tenant_id??null}});
    a=await person("alpha",tenantA,"SALES","CONTACTS:VIEW");
    b=await person("beta",tenantB,"ADMIN",null);
    platform=await person("platform",null,"SUPER_ADMIN",null);
    const makeContact=(tenant,user,suffix)=>prisma.contact.create({data:{tenant_fk:tenant.tenant_id,contact_owner_fk:user.user_id,contact_code:"SSO"+stamp+suffix,contact_firstname:"Synthetic "+suffix}});
    contactA=await makeContact(tenantA,a,"Alpha");contactB=await makeContact(tenantB,b,"Beta");
    const linkA=entry("1","11",a,tenantA),linkB=entry("1","12",b,tenantB),badPlatform=entry("9","11",platform,tenantA);
    broker=createServer(async(req,res)=>{
      if(req.method!=="POST"||req.headers.authorization!=="Basic "+Buffer.from("vsph-crm:"+secret).toString("base64")||req.headers.origin!==issuer)return response(res,401,{error:"denied"});
      let raw="";for await(const chunk of req)raw+=chunk;
      const fields=new URLSearchParams(raw);
      if(req.url==="/portal-api/sso/token"){
        const link=pending.get(fields.get("code"));pending.delete(fields.get("code"));
        if(!link||fields.get("grant_type")!=="authorization_code"||fields.get("redirect_uri")!==origin+"/v2/portal-sso/callback"||createHash("sha256").update(fields.get("code_verifier")||"").digest("base64url")!==challenge)return response(res,400,{error:"invalid_grant"});
        const access_token=token();sessions.set(access_token,{active:true,issuer,audience:"vsph-crm",...link,expires_at:new Date(Date.now()+3600000).toISOString()});
        return response(res,200,{issuer,audience:"vsph-crm",...link,access_token,expires_in:3600,token_type:"Bearer"});
      }
      if(req.url==="/portal-api/sso/introspect")return response(res,200,sessions.get(fields.get("token"))||{active:false});
      return response(res,404,{error:"denied"});
    });
    broker.listen(0,"127.0.0.1");await new Promise(resolve=>broker.once("listening",resolve));issuer="http://127.0.0.1:"+broker.address().port;
    Object.assign(process.env,{CRM_PORTAL_SSO_ENABLED:"true",CRM_PORTAL_ISSUER:issuer,CRM_PORTAL_CALLBACK_URL:origin+"/v2/portal-sso/callback",CRM_PORTAL_CLIENT_SECRET:secret,CRM_PORTAL_LINKS_JSON:JSON.stringify([linkA,linkB,badPlatform])});
    assert.equal((await request("/api/auth/portal/config")).status,200);
    assert.equal((await exchange(issue(linkA),"11",verifier,"https://evil.invalid")).status,403);
    assert.equal((await exchange(issue(linkA),"12")).status,403); // exact chosen org
    assert.equal((await exchange(issue(linkA),"11",token())).status,403); // wrong proof
    assert.equal((await exchange(issue(linkA,{override:{product_organization:tenantB.tenant_id}}))).status,403);
    assert.equal((await exchange(issue(linkA,{override:{subject:"99"}}))).status,403);
    assert.equal((await exchange(issue(badPlatform))).status,403); // no native platform role
    const code=issue(linkA),logged=await exchange(code);
    assert.equal(logged.status,200);
    const result=await logged.json(),native=result.token;
    assert.equal(result.user.id,a.user_id);assert.equal(result.user.tenantId,tenantA.tenant_id);assert.equal(result.user.role,"SALES");
    assert.equal(result.portal_organization,"11");assert.ok(!Object.hasOwn(result,"access_token"));
    assert.ok(!JSON.stringify(result).includes(hashes));
    assert.equal((await exchange(code)).status,403);
    const contacts=await request("/api/contacts",{headers:auth(native)});assert.equal(contacts.status,200);
    assert.equal((await request("/api/contacts/"+contactA.contact_id,{headers:auth(native)})).status,200);
    assert.equal((await request("/api/contacts/"+contactB.contact_id,{headers:auth(native)})).status,404);
    assert.equal((await request("/api/accounts",{headers:auth(native)})).status,403);
    assert.equal((await request("/api/contacts",{method:"POST",headers:{...auth(native),"Content-Type":"application/json"},body:"{}"})).status,403);
    assert.equal((await request("/api/tenants",{headers:auth(native)})).status,403);
    // The same portal subject is explicitly bound to a distinct native account in org 12,
    // with no transfer of CRM owner/admin permission from the portal role.
    const second=await exchange(issue(linkB),"12");assert.equal(second.status,200);
    const other=await second.json();assert.equal(other.user.id,b.user_id);assert.equal(other.user.tenantId,tenantB.tenant_id);
    assert.equal((await request("/api/contacts/"+contactA.contact_id,{headers:auth(other.token)})).status,404);
    // Native product entitlement and module action changes are enforced on SSO sessions,
    // even when the old local-only entitlement enforcement escape hatch is present.
    await prisma.organization_app_entitlement.update({where:{tenant_fk_app_code:{tenant_fk:tenantA.tenant_id,app_code:"CRM"}},data:{entitlement_status:"SUSPENDED"}});
    assert.equal((await request("/api/contacts",{headers:auth(native)})).status,403);
    assert.equal((await exchange(issue(linkA))).status,403);
    await prisma.organization_app_entitlement.update({where:{tenant_fk_app_code:{tenant_fk:tenantA.tenant_id,app_code:"CRM"}},data:{entitlement_status:"ACTIVE"}});
    await prisma.user.update({where:{user_id:a.user_id},data:{user_module_access:"ACCOUNTS:VIEW"}});
    assert.equal((await request("/api/contacts",{headers:auth(native)})).status,403);
    await prisma.user.update({where:{user_id:a.user_id},data:{user_module_access:"CONTACTS:VIEW"}});
    // Current link removed: old native SSO bearer cannot become a legacy token.
    process.env.CRM_PORTAL_LINKS_JSON=JSON.stringify([linkB]);
    assert.equal((await request("/api/contacts",{headers:auth(native)})).status,401);
    process.env.CRM_PORTAL_LINKS_JSON=JSON.stringify([linkA,linkB]);
    // Portal revocation is observed at actual API boundary. Legacy CRM sign-in
    // remains available with its own credentials, independently and explicitly.
    for(const [key,value] of sessions)if(value.product_subject===a.user_id)sessions.set(key,{active:false});
    assert.equal((await request("/api/contacts",{headers:auth(native)})).status,401);
    assert.equal((await request("/api/contacts",{headers:auth(other.token)})).status,200);
    const direct=await legacy(a);assert.equal(direct.status,200);
    const directToken=(await direct.json()).token;
    assert.equal((await request("/api/contacts",{headers:auth(directToken)})).status,200);
    process.env.CRM_PORTAL_SSO_ENABLED="false";
    assert.equal((await request("/api/auth/portal/config")).status,404);
    assert.equal((await request("/api/contacts",{headers:auth(other.token)})).status,401);
    assert.equal((await request("/api/contacts",{headers:auth(directToken)})).status,200);
    // No provisioning, grant mutation or password change occurred.
    assert.equal((await prisma.user.findUnique({where:{user_id:a.user_id}})).user_password,hashes);
    assert.equal(await prisma.tenant.count({where:{tenant_id:{in:[tenantA.tenant_id,tenantB.tenant_id]}}}),2);
  } finally {
    if(broker)await new Promise(resolve=>broker.close(resolve));
    await new Promise(resolve=>crm.close(resolve));
    // Entire fixture DB is discarded by the harness; no destructive operations
    // are ever run against an existing CRM database.
    await prisma.$disconnect();
  }
});

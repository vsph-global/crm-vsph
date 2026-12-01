import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";

test("email history HTTP discovery and detail preserve tenant and module boundaries",{skip:process.env.RUN_DB_TESTS!=="1"},async()=>{
  assert.equal(process.env.DATABASE_NAME,"crm_release_test");
  const target=new URL(process.env.DATABASE_URL);
  assert.equal(target.hostname,"127.0.0.1");assert.equal(target.pathname,"/crm_release_test");
  const {prisma}=await import("../src/lib/prisma.js");
  const {app}=await import("../src/server.js");
  const {hashPassword}=await import("../src/lib/passwords.js");
  const {signSessionToken}=await import("../src/lib/session.js");
  const stamp=randomUUID().replaceAll("-","").slice(0,16),tenants=[];
  let server;
  try{
    async function tenant(suffix){
      const row=await prisma.tenant.create({data:{tenant_name:"Email history test "+suffix,tenant_code:"E"+stamp+suffix,tenant_sync_status:"TEST"}});
      tenants.push(row.tenant_id);
      await prisma.organization_app_entitlement.create({data:{tenant_fk:row.tenant_id,app_code:"CRM",entitlement_status:"ACTIVE",last_synced_at:new Date()}});
      return row;
    }
    const a=await tenant("A"),b=await tenant("B");
    const user=async(org,name,grants)=>prisma.user.create({data:{tenant_fk:org.tenant_id,user_name:name,user_email:stamp+"."+name+"@example.test",user_password:await hashPassword("TestPassword123!"),user_role:"SALES",user_module_access:grants}});
    const reader=await user(a,"reader","CAMPAIGNS:VIEW"),denied=await user(a,"denied","CONTACTS:VIEW"),foreign=await user(b,"foreign","CAMPAIGNS:VIEW");
    const create=(org,owner,subject,extra={})=>prisma.campaign_email.create({data:{tenant_fk:org.tenant_id,sender_user_fk:owner.user_id,sender_email:"sender@example.test",subject,body_html:"<p>Fixture only</p>",status:"FAILED",recipient_count:2,sent_count:1,failed_count:1,created_at:new Date("2026-11-30T23:59:59.999Z"),...extra}});
    const alpha=await create(a,reader,"Alpha"),beta=await create(a,reader,"Beta");
    const outside=await create(a,reader,"Outside",{created_at:new Date("2026-12-01T00:00:00.000Z")});
    const sent=await create(a,reader,"Complete",{status:"SENT",sent_count:2,failed_count:0});
    const other=await create(b,foreign,"Foreign"),corrupt=await create(a,foreign,"Corrupt sender");
    await prisma.campaign_email_recipient.create({data:{campaign_email_fk:alpha.campaign_email_id,email:"snapshot@example.test",name:"Snapshot",status:"FAILED",error:"Synthetic failure"}});
    server=app.listen(0,"127.0.0.1");await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});
    const base="http://127.0.0.1:"+server.address().port;
    const request=async(actor,path)=>{const res=await fetch(base+path,{headers:{Authorization:"Bearer "+signSessionToken(actor)}});return {status:res.status,body:await res.json()};};
    const list=(actor,q="")=>request(actor,"/api/campaigns/emails?"+q);
    const q="summary=1&sender=reader&status=FAILED&dateFrom=2026-11-01&dateTo=2026-11-30&limit=1";
    const first=await list(reader,q);assert.equal(first.status,200,JSON.stringify(first.body));assert.equal(first.body.pagination.totalRecords,2);
    const second=await list(reader,q+"&page=2");assert.deepEqual([first.body.data[0].campaign_email_id,second.body.data[0].campaign_email_id],[alpha.campaign_email_id,beta.campaign_email_id].sort());
    assert.equal("body_html" in first.body.data[0],false);assert.equal(first.body.data[0].sent_count,1);assert.equal(first.body.data[0].failed_count,1);
    assert.equal((await list(reader,"summary=1&search=Alpha")).body.pagination.totalRecords,1);
    assert.equal((await list(reader,"summary=1&sender=foreign")).body.pagination.totalRecords,0);
    const all=await list(reader,"summary=1&tenant_fk="+b.tenant_id);assert.equal(all.body.pagination.totalRecords,5);assert.equal(all.body.data.find(row=>row.campaign_email_id===corrupt.campaign_email_id).sender,null);
    assert.equal((await list(reader,"status=SENT")).body.data[0].campaign_email_id,sent.campaign_email_id);
    assert.equal((await list(foreign)).body.pagination.totalRecords,1);
    assert.equal((await list(denied)).status,403);
    for(const invalid of ["status=PENDING","limit=101","sender=x&sender=y","dateFrom=2026-02-30","dateFrom=2026-12-01&dateTo=2026-11-30"])assert.equal((await list(reader,invalid)).status,400,invalid);
    const detail=await request(reader,"/api/campaigns/emails/"+alpha.campaign_email_id);assert.equal(detail.status,200);assert.equal(detail.body.data.recipients[0].email,"snapshot@example.test");
    assert.equal((await request(foreign,"/api/campaigns/emails/"+alpha.campaign_email_id)).status,404);
    assert.equal((await request(reader,"/api/campaigns/emails/"+other.campaign_email_id)).status,404);
    assert.equal((await request(denied,"/api/campaigns/emails/"+alpha.campaign_email_id)).status,403);
    assert.equal((await request(reader,"/api/campaigns/emails/"+corrupt.campaign_email_id)).body.data.sender,null);
    assert.ok(outside.campaign_email_id);
  }finally{
    if(server)await new Promise(resolve=>server.close(resolve));
    if(tenants.length){const where={tenant_fk:{in:tenants}};await prisma.campaign_email.deleteMany({where});await prisma.organization_app_entitlement.deleteMany({where});await prisma.user.deleteMany({where});await prisma.tenant.deleteMany({where:{tenant_id:{in:tenants}}});}
    await prisma.$disconnect();
  }
});

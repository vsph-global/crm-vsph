import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
test("opportunities HTTP discovery respects tenant and module boundaries", {skip:process.env.RUN_DB_TESTS!=="1"},async()=>{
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
      const row=await prisma.tenant.create({data:{tenant_name:"Opportunity test "+suffix,tenant_code:"A"+stamp+suffix,tenant_sync_status:"TEST"}});
      tenants.push(row.tenant_id);
      await prisma.organization_app_entitlement.create({data:{tenant_fk:row.tenant_id,app_code:"CRM",entitlement_status:"ACTIVE",last_synced_at:new Date()}});
      return row;
    }
    const a=await tenant("A"),b=await tenant("B");
    const user=async(org,name,grants)=>prisma.user.create({data:{tenant_fk:org.tenant_id,user_name:name,user_email:stamp+"."+name+"@example.test",user_password:await hashPassword("TestPassword123!"),user_role:"SALES",user_module_access:grants}});
    // Authentication rehydrates users from DB; no password login is exercised.
    const reader=await user(a,"reader","OPPORTUNITIES:VIEW|ACCOUNTS:VIEW"),second=await user(a,"second","OPPORTUNITIES:VIEW|ACCOUNTS:VIEW"),denied=await user(a,"denied","CONTACTS:VIEW"),foreign=await user(b,"foreign","OPPORTUNITIES:VIEW|ACCOUNTS:VIEW");
    const restricted=await user(a,"restricted","OPPORTUNITIES:VIEW");
    const account=(org,owner,suffix)=>prisma.account.create({data:{tenant_fk:org.tenant_id,account_owner_fk:owner.user_id,account_code:"O"+stamp+suffix,account_name:suffix}});
    const alpha=await account(a,reader,"Alpha"),other=await account(b,foreign,"Foreign company");
    const opp=(org,owner,name,stage,date,accountId)=>prisma.opportunity.create({data:{tenant_fk:org.tenant_id,opportunity_owner_fk:owner.user_id,opportunity_name:name,opportunity_stage:stage,opportunity_close_date:new Date(date),opportunity_account_fk:accountId}});
    const first=await opp(a,reader,"First","PITCH_DONE","2026-12-01T12:00:00Z",alpha.account_id);
    const secondRow=await opp(a,second,"Second","FOLLOW_UP","2026-12-02T23:00:00Z",alpha.account_id);
    await opp(b,foreign,"Foreign","FOLLOW_UP","2026-12-02T23:00:00Z",other.account_id);
    await opp(a,reader,"Corrupt relation",null,"2026-12-03T00:00:00Z",other.account_id);
    server=app.listen(0,"127.0.0.1");await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});
    const base="http://127.0.0.1:"+server.address().port;
    const request=async(actor,path)=>{const res=await fetch(base+path,{headers:{Authorization:"Bearer "+signSessionToken(actor)}});return {status:res.status,body:await res.json()};};
    const list=(actor,q="")=>request(actor,"/api/opportunities?"+q);
    const legacy=await list(reader);assert.equal(legacy.status,200,JSON.stringify(legacy.body));assert.equal(legacy.body.pagination.totalRecords,3);
    const found=await list(reader,"discovery=1&account="+alpha.account_id+"&stage=FOLLOW_UP&closeFrom=2026-12-02&closeTo=2026-12-02&sort=close_desc");
    assert.equal(found.status,200,JSON.stringify(found.body));assert.deepEqual(found.body.data.map(row=>row.opportunity_id),[secondRow.opportunity_id]);
    assert.equal((await list(reader,"owner=me")).body.pagination.totalRecords,2);
    assert.equal((await list(reader,"search=Alpha&discovery=1")).body.pagination.totalRecords,2);
    assert.equal((await list(restricted,"search=Alpha&discovery=1")).body.pagination.totalRecords,0);
    assert.equal((await list(reader,"account="+other.account_id)).body.pagination.totalRecords,0);
    assert.equal((await list(reader,"search=Foreign+company&discovery=1")).body.pagination.totalRecords,0);
    assert.equal((await list(reader,"owner="+foreign.user_id)).body.pagination.totalRecords,0);
    assert.equal((await list(reader,"tenant_fk="+b.tenant_id)).body.pagination.totalRecords,3);
    assert.equal((await list(reader,"owner=me&owner=other")).status,400);
    assert.equal((await list(reader,"closeFrom=2026-02-30")).status,400);
    assert.equal((await list(denied)).status,403);
    const options=await request(reader,"/api/opportunities/filter-options?kind=account");
    assert.equal(options.status,200,JSON.stringify(options.body));assert.deepEqual(options.body.data,[{id:alpha.account_id,label:"Alpha"}]);
    assert.equal((await request(restricted,"/api/opportunities/filter-options?kind=account")).status,400);
    assert.equal((await request(denied,"/api/opportunities/filter-options?kind=owner")).status,403);
    const owners=await request(reader,"/api/opportunities/filter-options?kind=owner");
    assert.equal(owners.status,200);assert.deepEqual(new Set(owners.body.data.map(row=>row.id)),new Set([reader.user_id,second.user_id]));
    const safe=await list(reader,"search=Corrupt relation");
    assert.equal(safe.body.data[0].opportunity_account,null);
    const restrictedRow=await list(restricted,"discovery=1&search=First");
    assert.equal(restrictedRow.body.data[0].opportunity_id,first.opportunity_id);assert.equal(restrictedRow.body.data[0].opportunity_account,null);
  }finally{
    if(server)await new Promise(resolve=>server.close(resolve));
    if(tenants.length){
      const where={tenant_fk:{in:tenants}};
      await prisma.opportunity.deleteMany({where});await prisma.account.deleteMany({where});
      await prisma.organization_app_entitlement.deleteMany({where});await prisma.user.deleteMany({where});await prisma.tenant.deleteMany({where:{tenant_id:{in:tenants}}});
    }
    await prisma.$disconnect();
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";

test("campaigns HTTP discovery validates input and applies full tenant-scoped filters before paging",{skip:process.env.RUN_DB_TESTS!=="1"},async()=>{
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
      const row=await prisma.tenant.create({data:{tenant_name:"Campaign test "+suffix,tenant_code:"C"+stamp+suffix,tenant_sync_status:"TEST"}});
      tenants.push(row.tenant_id);
      await prisma.organization_app_entitlement.create({data:{tenant_fk:row.tenant_id,app_code:"CRM",entitlement_status:"ACTIVE",last_synced_at:new Date()}});
      return row;
    }
    const a=await tenant("A"),b=await tenant("B");
    const user=async(org,name,grants)=>prisma.user.create({data:{tenant_fk:org.tenant_id,user_name:name,user_email:stamp+"."+name+"@example.test",user_password:await hashPassword("TestPassword123!"),user_role:"SALES",user_module_access:grants}});
    const reader=await user(a,"reader","CAMPAIGNS:VIEW"),second=await user(a,"second","CAMPAIGNS:VIEW"),denied=await user(a,"denied","CONTACTS:VIEW"),foreign=await user(b,"foreign","CAMPAIGNS:VIEW");
    const create=(org,name,owner,extra={})=>prisma.campaign.create({data:{tenant_fk:org.tenant_id,campaign_name:name,campaign_user_fk:owner?.user_id||null,campaign_created_at:new Date("2026-11-30T23:59:59.999Z"),...extra}});
    const alpha=await create(a,"Alpha",reader),beta=await create(a,"Beta",reader);
    const other=await create(a,"Other",second),unassigned=await create(a,"Unassigned",null);
    await create(a,"Outside",reader,{campaign_created_at:new Date("2026-12-01T00:00:00.000Z")});
    const deleted=await create(a,"Deleted",reader,{campaign_deleted_at:new Date()});
    await create(b,"Foreign",foreign);
    const corrupt=await create(a,"Corrupt owner",foreign);
    const full=await user(a,"full","CAMPAIGNS:VIEW,EDIT|CONTACTS:VIEW|OPPORTUNITIES:VIEW"),contactsOnly=await user(a,"contacts-only","CAMPAIGNS:VIEW|CONTACTS:VIEW"),oppsOnly=await user(a,"opps-only","CAMPAIGNS:VIEW|OPPORTUNITIES:VIEW");
    const contact=(org,name,extra={})=>prisma.contact.create({data:{tenant_fk:org.tenant_id,contact_code:"C"+stamp+name,contact_firstname:name,contact_campaign_fk:alpha.campaign_id,...extra}});
    const live=await contact(a,"Live");await contact(a,"Deleted",{contact_deleted_at:new Date()});await contact(b,"Foreign");
    const opp=(org,owner,name,stage)=>prisma.opportunity.create({data:{tenant_fk:org.tenant_id,opportunity_owner_fk:owner.user_id,opportunity_campaign_id:alpha.campaign_id,opportunity_name:name,opportunity_close_date:new Date("2027-01-01"),opportunity_stage:stage}});
    await opp(a,reader,"Open","FOLLOW_UP");await opp(a,reader,"Won","CLOSED_WON");await opp(a,reader,"Lost","CLOSED_LOST");await opp(a,reader,"Unset",null);await opp(b,foreign,"Foreign","PITCH_DONE");
    server=app.listen(0,"127.0.0.1");await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});
    const base="http://127.0.0.1:"+server.address().port;
    const request=async(actor,path)=>{const response=await fetch(base+path,{headers:{Authorization:"Bearer "+signSessionToken(actor)}});return {status:response.status,body:await response.json()};};
    const list=(actor,q="")=>request(actor,"/api/campaigns?"+q);
    const q="discovery=1&search=reader&owner=me&dateFrom=2026-11-01&dateTo=2026-11-30&sort=name_asc&limit=1";
    const first=await list(reader,q);assert.equal(first.status,200,JSON.stringify(first.body));assert.equal(first.body.pagination.totalRecords,2);assert.equal(first.body.data[0].campaign_id,alpha.campaign_id);assert.deepEqual(first.body.data[0]._count,{});assert.deepEqual(first.body.data[0].relationshipContext,{contacts:{status:"restricted"},openOpportunities:{status:"restricted"}});
    assert.equal((await list(reader,q+"&page=2")).body.data[0].campaign_id,beta.campaign_id);
    const ties=await list(reader,"owner=me&dateTo=2026-11-30");assert.deepEqual(ties.body.data.map(row=>row.campaign_id),[alpha.campaign_id,beta.campaign_id].sort());
    const legacy=await list(reader,"limit=100&tenant_fk="+b.tenant_id);assert.equal(legacy.status,200);assert.equal(legacy.body.pagination.totalRecords,6);assert.ok(legacy.body.data.every(row=>row.tenant_fk===a.tenant_id&&row._count));
    assert.equal(legacy.body.data.find(row=>row.campaign_id===corrupt.campaign_id).user,null);
    assert.equal((await list(reader,"search=reader")).body.pagination.totalRecords,0);
    assert.equal((await list(reader,"discovery=1&search=foreign")).body.pagination.totalRecords,0);
    assert.equal((await list(reader,"owner="+foreign.user_id)).body.pagination.totalRecords,0);
    assert.deepEqual((await list(reader,"owner=unset")).body.data.map(row=>row.campaign_id),[unassigned.campaign_id]);
    assert.deepEqual((await list(reader,"owner="+second.user_id)).body.data.map(row=>row.campaign_id),[other.campaign_id]);
    assert.equal((await list(foreign)).body.pagination.totalRecords,1);
    assert.equal((await list(denied)).status,403);
    for(const invalid of ["owner=me&owner=other","limit=1001","dateFrom=2026-02-30","dateFrom=2026-12-01&dateTo=2026-11-30","sort=constructor"])assert.equal((await list(reader,invalid)).status,400,invalid);
    const owners=await request(reader,"/api/campaigns/owner-options");
    assert.equal(owners.status,200,JSON.stringify(owners.body));assert.deepEqual(new Set(owners.body.data.map(x=>x.id)),new Set([reader.user_id,second.user_id]));
    assert.deepEqual((await request(reader,"/api/campaigns/owner-options?search=second")).body.data,[{id:second.user_id,label:"second"}]);
    assert.equal((await request(denied,"/api/campaigns/owner-options")).status,403);
    const related=await list(full,"discovery=1&search=Alpha");
    assert.equal(related.status,200,JSON.stringify(related.body));assert.deepEqual(related.body.data[0]._count,{contacts:1,opportunities:4});assert.deepEqual(related.body.data[0].relationshipContext,{contacts:{status:"available",count:1},openOpportunities:{status:"available",count:1}});
    const zero=await list(full,"discovery=1&search=Beta");assert.deepEqual(zero.body.data[0].relationshipContext,{contacts:{status:"available",count:0},openOpportunities:{status:"available",count:0}});
    assert.deepEqual((await list(reader,"search=Alpha")).body.data[0]._count,{});
    assert.deepEqual((await list(contactsOnly,"discovery=1&search=Alpha")).body.data[0].relationshipContext,{contacts:{status:"available",count:1},openOpportunities:{status:"restricted"}});
    assert.deepEqual((await list(oppsOnly,"discovery=1&search=Alpha")).body.data[0].relationshipContext,{contacts:{status:"restricted"},openOpportunities:{status:"available",count:1}});
    const detailPath="/api/campaigns/"+alpha.campaign_id;
    const restricted=await request(reader,detailPath);assert.equal(restricted.status,200);assert.equal("contacts" in restricted.body.data,false);assert.equal("opportunities" in restricted.body.data,false);assert.deepEqual(restricted.body.data._count,{});
    const contactDetail=await request(contactsOnly,detailPath);assert.deepEqual(contactDetail.body.data.contacts.map(x=>x.contact_id),[live.contact_id]);assert.equal("opportunities" in contactDetail.body.data,false);
    const oppDetail=await request(oppsOnly,detailPath);assert.equal("contacts" in oppDetail.body.data,false);assert.equal(oppDetail.body.data.opportunities.length,4);assert.ok(oppDetail.body.data.opportunities.every(row=>row.opportunity_name!=="Foreign"));
    const fullDetail=await request(full,detailPath);assert.deepEqual(fullDetail.body.data._count,{contacts:1,opportunities:4});
    assert.equal((await request(reader,"/api/campaigns/"+corrupt.campaign_id)).body.data.user,null);
    assert.equal((await request(foreign,detailPath)).status,404);assert.equal((await request(denied,detailPath)).status,403);
    const deletedPath="/api/campaigns/"+deleted.campaign_id;
    assert.equal((await request(full,deletedPath)).status,404);
    const update=async(actor,path)=>fetch(base+path,{method:"PUT",headers:{Authorization:"Bearer "+signSessionToken(actor),"Content-Type":"application/json"},body:JSON.stringify({campaign_name:"Should not change"})});
    assert.equal((await update(full,deletedPath)).status,404);
    assert.equal((await update(reader,detailPath)).status,403);
    assert.equal((await prisma.campaign.findUnique({where:{campaign_id:deleted.campaign_id}})).campaign_name,"Deleted");
  }finally{
    if(server)await new Promise(resolve=>server.close(resolve));
    if(tenants.length){const where={tenant_fk:{in:tenants}};await prisma.opportunity.deleteMany({where});await prisma.contact.deleteMany({where});await prisma.campaign.deleteMany({where});await prisma.organization_app_entitlement.deleteMany({where});await prisma.user.deleteMany({where});await prisma.tenant.deleteMany({where:{tenant_id:{in:tenants}}});}
    await prisma.$disconnect();
  }
});

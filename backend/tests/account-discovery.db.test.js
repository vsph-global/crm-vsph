import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
test("accounts HTTP discovery respects tenant and module boundaries", {skip:process.env.RUN_DB_TESTS!=="1"},async()=>{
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
      const row=await prisma.tenant.create({data:{tenant_name:"Account test "+suffix,tenant_code:"A"+stamp+suffix,tenant_sync_status:"TEST"}});
      tenants.push(row.tenant_id);
      await prisma.organization_app_entitlement.create({data:{tenant_fk:row.tenant_id,app_code:"CRM",entitlement_status:"ACTIVE",last_synced_at:new Date()}});
      return row;
    }
    const a=await tenant("A"),b=await tenant("B");
    const user=async(org,name,grants)=>prisma.user.create({data:{tenant_fk:org.tenant_id,user_name:name,user_email:stamp+"."+name+"@example.test",user_password:await hashPassword("TestPassword123!"),user_role:"SALES",user_module_access:grants}});
    // Authentication rehydrates users from DB; no password login is exercised.
    const reader=await user(a,"reader","ACCOUNTS:VIEW"),second=await user(a,"second","ACCOUNTS:VIEW"),denied=await user(a,"denied","CONTACTS:VIEW"),foreign=await user(b,"foreign","ACCOUNTS:VIEW");
    const industry=(org,name)=>prisma.industry.create({data:{tenant_fk:org.tenant_id,industry_name:name}});
    const ia=await industry(a,"Technology"),ib=await industry(b,"Foreign industry");
    const account=(org,owner,suffix,extra={})=>prisma.account.create({data:{tenant_fk:org.tenant_id,account_owner_fk:owner.user_id,account_code:"A"+stamp+suffix,account_name:suffix,...extra}});
    const alpha=await account(a,reader,"Alpha",{account_type:"PROSPECT",account_industry_fk:ia.industry_id,account_city:"",account_billing_address:{create:{billing_city:"Pune"}}});
    const beta=await account(a,second,"Beta",{account_type:"PROSPECT",account_industry_fk:ia.industry_id});
    await account(a,reader,"Deleted",{account_type:"PROSPECT",account_deleted_at:new Date()});
    await account(b,foreign,"Foreign",{account_type:"PROSPECT",account_industry_fk:ib.industry_id});
    const full=await user(a,"full","ACCOUNTS:VIEW|CONTACTS:VIEW|OPPORTUNITIES:VIEW");
    const contactsOnly=await user(a,"contacts-only","ACCOUNTS:VIEW|CONTACTS:VIEW");
    const contact=(org,suffix,extra={})=>prisma.contact.create({data:{tenant_fk:org.tenant_id,contact_code:"A"+stamp+suffix,contact_firstname:suffix,contact_account_fk:alpha.account_id,...extra}});
    await contact(a,"LiveContact");await contact(a,"DeletedContact",{contact_deleted_at:new Date()});await contact(b,"ForeignContact");
    const opp=(org,owner,suffix,stage)=>prisma.opportunity.create({data:{tenant_fk:org.tenant_id,opportunity_owner_fk:owner.user_id,opportunity_account_fk:alpha.account_id,opportunity_name:suffix,opportunity_close_date:new Date("2027-01-01"),opportunity_stage:stage}});
    await opp(a,reader,"Open","FOLLOW_UP");await opp(a,reader,"Won","CLOSED_WON");await opp(a,reader,"Lost","CLOSED_LOST");await opp(a,reader,"Unset",null);await opp(b,foreign,"Foreign","PITCH_DONE");
    server=app.listen(0,"127.0.0.1");await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});
    const base="http://127.0.0.1:"+server.address().port;
    const request=async(actor,path)=>{const r=await fetch(base+path,{headers:{Authorization:"Bearer "+signSessionToken(actor)}});return {status:r.status,body:await r.json()};};
    const list=(actor,q="")=>request(actor,"/api/accounts?"+q);
    const first=await list(reader,"type=PROSPECT&status=ACTIVE&sort=name_asc&limit=1");
    assert.equal(first.status,200,JSON.stringify(first.body));assert.equal(first.body.pagination.totalRecords,2);assert.equal(first.body.data[0].account_id,alpha.account_id);
    assert.equal((await list(reader,"type=PROSPECT&sort=name_asc&limit=1&page=2")).body.data[0].account_id,beta.account_id);
    assert.deepEqual((await list(reader,"owner=me&industry="+ia.industry_id)).body.data.map(x=>x.account_id),[alpha.account_id]);
    assert.equal((await list(reader,"search="+alpha.account_code)).body.pagination.totalRecords,1);
    assert.equal((await list(reader,"search=Pune")).body.pagination.totalRecords,1);
    assert.equal((await list(reader,"owner="+foreign.user_id)).body.pagination.totalRecords,0);
    assert.equal((await list(reader,"industry="+ib.industry_id)).body.pagination.totalRecords,0);
    assert.equal((await list(reader,"tenant_fk="+b.tenant_id)).body.pagination.totalRecords,2);
    assert.equal((await list(reader,"owner=me&owner="+foreign.user_id)).status,400);
    assert.equal((await list(reader,"sort=invalid")).status,400);
    assert.equal((await list(denied)).status,403);
    const owners=await request(reader,"/api/accounts/filter-options?kind=owner");
    assert.equal(owners.status,200);assert.deepEqual(new Set(owners.body.data.map(x=>x.id)),new Set([reader.user_id,second.user_id]));
    const industries=await request(reader,"/api/accounts/filter-options?kind=industry");
    assert.deepEqual(industries.body.data,[{id:ia.industry_id,label:"Technology"}]);
    assert.equal((await request(denied,"/api/accounts/filter-options?kind=owner")).status,403);
    assert.equal((await request(reader,"/api/accounts/filter-options?kind=invalid")).status,400);
    const plain=await list(full,"search="+alpha.account_code);
    assert.equal(plain.body.data[0].relationshipContext,undefined);
    const context=await list(full,"context=1&sort=name_asc");
    assert.equal(context.status,200,JSON.stringify(context.body));
    assert.deepEqual(context.body.data[0].relationshipContext,{ownerName:"reader",contacts:{status:"available",count:1},openOpportunities:{status:"available",count:1}});
    assert.deepEqual(context.body.data[1].relationshipContext.contacts,{status:"available",count:0});
    const restricted=await list(reader,"context=1&search="+alpha.account_code);
    assert.deepEqual(restricted.body.data[0].relationshipContext.contacts,{status:"restricted"});
    assert.deepEqual(restricted.body.data[0].relationshipContext.openOpportunities,{status:"restricted"});
    const partial=await list(contactsOnly,"context=1&search="+alpha.account_code);
    assert.deepEqual(partial.body.data[0].relationshipContext.contacts,{status:"available",count:1});
    assert.deepEqual(partial.body.data[0].relationshipContext.openOpportunities,{status:"restricted"});
    assert.equal((await list(reader,"context=bad")).status,400);
    // The detail endpoint must not bypass the list's relationship permission boundary.
    const detailPath="/api/accounts/"+alpha.account_id;
    const deniedDetail=await request(reader,detailPath);
    assert.equal(deniedDetail.status,200);
    assert.equal("account_contacts" in deniedDetail.body.data,false);
    assert.equal("opportunities" in deniedDetail.body.data,false);
    const contactDetail=await request(contactsOnly,detailPath);
    assert.equal(contactDetail.status,200);
    assert.equal(contactDetail.body.data.account_contacts.length,1);
    assert.equal("opportunities" in contactDetail.body.data,false);
    const fullDetail=await request(full,detailPath);
    assert.equal(fullDetail.status,200);
    assert.equal(fullDetail.body.data.account_contacts.length,1);
    assert.equal(fullDetail.body.data.opportunities.length,4);
    assert.ok(fullDetail.body.data.opportunities.every(row=>row.opportunity_name!=="Foreign"));
    assert.equal((await request(foreign,detailPath)).status,404);
    assert.equal((await request(denied,detailPath)).status,403);
    // A corrupt foreign industry FK must not expose a tenant's label in list or detail.
    await prisma.account.update({where:{account_id:beta.account_id},data:{account_industry_fk:ib.industry_id}});
    const corrupt=await list(reader,"search="+beta.account_code);
    assert.equal(corrupt.body.data[0].industry,null);assert.equal(corrupt.body.data[0].account_industry,"");
    const corruptDetail=await request(reader,"/api/accounts/"+beta.account_id);
    assert.equal(corruptDetail.body.data.industry,null);
    await prisma.account.update({where:{account_id:beta.account_id},data:{account_industry_fk:ia.industry_id}});
    const writer=await user(a,"writer","ACCOUNTS:VIEW,DELETE");
    const foreignAccount=await prisma.account.findFirst({where:{tenant_fk:b.tenant_id}});
    const remove=async(actor,ids)=>{const r=await fetch(base+"/api/accounts",{method:"DELETE",headers:{Authorization:"Bearer "+signSessionToken(actor),"Content-Type":"application/json"},body:JSON.stringify({ids})});return {status:r.status,body:await r.json()};};
    assert.equal((await remove(reader,[beta.account_id])).status,403);
    assert.equal((await remove(writer,[])).status,400);
    assert.equal((await remove(writer,[{}])).status,400);
    const deletion=await remove(writer,[beta.account_id,beta.account_id,foreignAccount.account_id,"missing"]);
    assert.equal(deletion.status,200);assert.equal(deletion.body.deletedCount,1);
    assert.equal((await remove(writer,[beta.account_id])).body.deletedCount,0);
    assert.equal((await list(reader)).body.pagination.totalRecords,1);
    assert.equal((await list(foreign)).body.pagination.totalRecords,1);
  }finally{
    if(server)await new Promise(resolve=>server.close(resolve));
    // Explicit cleanup in dependency order, restricted to newly generated tenant IDs.
    if(tenants.length){
      const where={tenant_fk:{in:tenants}};
      const accounts=await prisma.account.findMany({where,select:{account_id:true}});
      await prisma.billing.deleteMany({where:{billing_account_fk:{in:accounts.map(x=>x.account_id)}}});
      await prisma.opportunity.deleteMany({where});await prisma.contact.deleteMany({where});
      await prisma.account.deleteMany({where});await prisma.industry.deleteMany({where});
      await prisma.organization_app_entitlement.deleteMany({where});await prisma.user.deleteMany({where});await prisma.tenant.deleteMany({where:{tenant_id:{in:tenants}}});
    }
    await prisma.$disconnect();
  }
});

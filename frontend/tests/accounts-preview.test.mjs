import test from "node:test";
import assert from "node:assert/strict";
import {createAccountsPreviewStore} from "../src/dev/accountsPreviewFixtures.js";
test("preview pages, search and deletion are isolated",async()=>{
  const {request}=createAccountsPreviewStore();
  const first=await request("GET","/api/accounts?page=1&limit=20");
  assert.equal(first.data.length,20);assert.equal(first.pagination.totalRecords,28);
  const second=await request("GET","/api/accounts?page=2&limit=20");assert.equal(second.data.length,8);
  assert.equal((await request("GET","/api/accounts?search=Apex")).data.length,1);
  await request("DELETE","/api/accounts",{ids:[first.data[0].account_id]});
  assert.equal((await request("GET","/api/accounts")).pagination.totalRecords,27);
  await assert.rejects(request("POST","/api/accounts",{}));
  await assert.rejects(request("GET","https://example.com/api/accounts"));
});
test("empty and error fixtures do not depend on a backend",async()=>{
  assert.equal((await createAccountsPreviewStore({empty:true}).request("GET","/api/accounts")).data.length,0);
  const {request}=createAccountsPreviewStore({failFirst:true});
  await assert.rejects(request("GET","/api/accounts"));
  assert.equal((await request("GET","/api/accounts")).pagination.totalRecords,28);
});

test("compound filters and sort act before pagination, including personal views and codes",async()=>{
  const {request}=createAccountsPreviewStore();
  const mine=await request("GET","/api/accounts?owner=me&limit=1&sort=name_asc");
  assert.equal(mine.pagination.totalRecords,10);assert.equal(mine.data[0].account_name,"Apex Technologies");
  const second=await request("GET","/api/accounts?owner=me&limit=1&page=2&sort=name_asc");
  assert.notEqual(second.data[0].account_id,mine.data[0].account_id);
  const compound=await request("GET","/api/accounts?owner=me&type=CUSTOMER&status=ACTIVE");
  assert.ok(compound.data.length>0);assert.ok(compound.data.every(x=>x.account_type==="CUSTOMER"&&x.account_account_status==="ACTIVE"&&x.account_owner_fk==="preview-account-owner"));
  assert.equal((await request("GET","/api/accounts?search=ACC-000028")).data[0].account_id,"preview-account-28");
  const options=await request("GET","/api/accounts/filter-options?kind=industry&search=Tech");
  assert.deepEqual(options.data,[{id:"preview-industry-0",label:"Technology"}]);
  assert.equal((await request("GET","/api/accounts/filter-options?kind=owner")).data.length,2);
});

test("relationship fixture distinguishes restricted, unavailable and real zero",async()=>{
  const q="/api/accounts?context=1&search=ACC-000005";
  const all=await createAccountsPreviewStore().request("GET",q);
  assert.deepEqual(all.data[0].relationshipContext.contacts,{status:"available",count:0});
  const none=await createAccountsPreviewStore({relationshipAccess:"none"}).request("GET",q);
  assert.deepEqual(none.data[0].relationshipContext.contacts,{status:"restricted"});
  const unavailable=await createAccountsPreviewStore({relationshipAccess:"unavailable"}).request("GET",q);
  assert.deepEqual(unavailable.data[0].relationshipContext.contacts,{status:"unavailable"});
  assert.equal((await createAccountsPreviewStore().request("GET","/api/accounts")).data[0].relationshipContext,undefined);
});

test("fixture deletions are counted, reject read-only access, and can recover after a failure",async()=>{
  const {request}=createAccountsPreviewStore({failDeleteId:"preview-account-2"});
  assert.equal((await request("DELETE","/api/accounts",{ids:["preview-account-1"]})).deletedCount,1);
  assert.equal((await request("DELETE","/api/accounts",{ids:["preview-account-1"]})).deletedCount,0);
  await assert.rejects(request("DELETE","/api/accounts",{ids:["preview-account-2"]}));
  assert.equal((await request("DELETE","/api/accounts",{ids:["preview-account-2"]})).deletedCount,1);
  await assert.rejects(createAccountsPreviewStore({relationshipAccess:"none"}).request("DELETE","/api/accounts",{ids:["preview-account-1"]}));
});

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

import test from "node:test";
import assert from "node:assert/strict";
import {AccountQueryError,buildAccountListQuery,buildAccountFilterOptions} from "../src/lib/accountListQuery.js";
const tenant={tenant_fk:"tenant-a"};
test("legacy defaults and limits remain compatible with account selectors",()=>{
  const q=buildAccountListQuery({},tenant,"user-a");
  assert.equal(q.limit,50);assert.equal(q.page,1);assert.equal(q.skip,0);
  assert.deepEqual(q.where,{...tenant,account_deleted_at:null});
  assert.equal(buildAccountListQuery({limit:"100"},tenant,"user-a").limit,100);
  assert.deepEqual(buildAccountListQuery({tenant_fk:"tenant-b"},tenant,"user-a").where,q.where);
});
test("combined discovery predicates apply before pagination with deterministic order",()=>{
  const q=buildAccountListQuery({page:"2",limit:"20",search:"ACC",type:"COMPETITER",status:"ACTIVE",industry:"i1",owner:"u1",sort:"name_asc"},tenant,"me");
  assert.equal(q.skip,20);assert.equal(q.where.account_owner_fk,"u1");assert.deepEqual(q.where.owner,{is:tenant});
  assert.deepEqual(q.where.industry,{is:tenant});assert.equal(q.where.account_industry_fk,"i1");
  assert.equal(q.where.account_account_status,"ACTIVE");assert.equal(q.where.account_type,"COMPETITER");
  assert.ok(q.where.OR.some(x=>x.account_code?.contains==="ACC"));
  assert.deepEqual(q.orderBy,[{account_name:"asc"},{account_id:"asc"}]);
});
test("personal owner, optional unset fields, legacy competitor alias",()=>{
  const q=buildAccountListQuery({owner:"me",industry:"unset",type:"unset"},tenant,"authenticated");
  assert.equal(q.where.account_owner_fk,"authenticated");assert.equal(q.where.account_industry_fk,null);assert.equal(q.where.account_type,null);
  assert.equal(buildAccountListQuery({type:"COMPETITOR"},tenant,"u").where.account_type,"COMPETITER");
  assert.throws(()=>buildAccountListQuery({owner:"me"},tenant,null),AccountQueryError);
});
test("invalid scalar, enum and pagination values reject before database access",()=>{
  for(const params of [{page:"0"},{limit:"1001"},{page:"1000000",limit:"1000"},{limit:"1.5"},{status:"SUSPENDED"},{type:"bogus"},{sort:"__proto__"},{owner:["me","u2"]},{industry:{id:"x"}},{search:"x".repeat(201)}]){
    assert.throws(()=>buildAccountListQuery(params,tenant,"u"),AccountQueryError,JSON.stringify(params));
  }
});
test("owner and industry option queries scope both relation and live accounts and bound results",()=>{
  for(const [kind,model,relation,id,label] of [["owner","user","user_accounts","user_id","user_name"],["industry","industry","accounts","industry_id","industry_name"]]){
    const q=buildAccountFilterOptions({kind,search:"Alpha"},tenant);
    assert.equal(q.model,model);assert.deepEqual(q.args.where,{...tenant,[relation]:{some:{...tenant,account_deleted_at:null}},[label]:{contains:"Alpha"}});
    assert.deepEqual(q.args.select,{[id]:true,[label]:true});assert.equal(q.args.take,51);
  }
  assert.throws(()=>buildAccountFilterOptions({kind:"bad"},tenant),AccountQueryError);
  assert.throws(()=>buildAccountFilterOptions({kind:"owner",tenant_fk:"b"},tenant),AccountQueryError);
});

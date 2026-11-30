import test from "node:test";
import assert from "node:assert/strict";
import {resolveCampaignOwner} from "../src/lib/campaignOwnership.js";
const users=[{user_id:"a",tenant_fk:"one",user_role:"USER"},{user_id:"b",tenant_fk:"two",user_role:"ADMIN"},{user_id:"p",tenant_fk:"one",user_role:"SUPER_ADMIN"}];
const db={user:{findFirst:async({where,select})=>{
 assert.deepEqual(select,{user_id:true});
 const row=users.find(u=>u.user_id===where.user_id&&u.tenant_fk===where.tenant_fk&&u.user_role!==where.user_role.not);
 return row?{user_id:row.user_id}:null;
}}};
test("campaign owner must match the exact tenant and cannot be a platform identity",async()=>{
 assert.deepEqual(await resolveCampaignOwner(db,"one","a"),{ok:true,owner:"a"});
 for(const key of ["b","p","unknown",{}," "])assert.deepEqual(await resolveCampaignOwner(db,"one",key),{ok:false});
 assert.deepEqual(await resolveCampaignOwner(db,"two","b"),{ok:true,owner:"b"});
});
test("unassigned campaign is valid without an ownership lookup",async()=>{
 for(const value of [undefined,null,""])assert.deepEqual(await resolveCampaignOwner({}, "one",value),{ok:true,owner:null});
});

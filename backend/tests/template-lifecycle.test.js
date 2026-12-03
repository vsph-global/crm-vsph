import test from "node:test";
import assert from "node:assert/strict";
import {normalizeTemplateInput,resolveTemplateWrite,findDeliveryTemplate} from "../src/lib/templateLifecycle.js";
test("draft input preserves authored HTML, ready validation and status are strict",()=>{
 assert.deepEqual(normalizeTemplateInput({status:"DRAFT",body_html:"  <p>Hi</p>  "}),{body_html:"  <p>Hi</p>  ",status:"DRAFT"});
 assert.throws(()=>normalizeTemplateInput({status:"unknown"}),/Invalid template status/);
 assert.throws(()=>normalizeTemplateInput({is_default:"false"}),/Invalid default flag/);
 assert.throws(()=>resolveTemplateWrite({status:"READY",name:"N"}),/Subject is required/);
 assert.equal(resolveTemplateWrite({status:"DRAFT",is_default:false},{name:"N",status:"READY",is_default:true}).is_default,false);
});
test("campaign send and test eligibility uses tenant-scoped lookup, rejects drafts and missing references",async()=>{
 const lookup=async query=>{assert.equal(query.where.tenant_fk,"tenant-a");assert.equal(query.select.status,true);return {status:"DRAFT"};};
 await assert.rejects(findDeliveryTemplate(lookup,"tenant-a","draft"),error=>error.status===409);
 await assert.rejects(findDeliveryTemplate(async()=>null,"tenant-a","foreign"),error=>error.status===404);
 assert.equal(await findDeliveryTemplate(()=>assert.fail("lookup"),"tenant-a",undefined),null);
 assert.equal((await findDeliveryTemplate(async()=>({status:"READY",name:"Ready"}),"tenant-a","ready")).name,"Ready");
});

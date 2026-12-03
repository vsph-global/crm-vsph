import test from "node:test";
import assert from "node:assert/strict";
import {normalizeTemplateInput,resolveTemplateWrite,findDeliveryTemplate,duplicateTemplateData} from "../src/lib/templateLifecycle.js";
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

test("category and duplication preserve source without carrying identity or delivery flags",()=>{
 assert.throws(()=>normalizeTemplateInput({category:"bad"}),/Invalid template category/);
 assert.equal(normalizeTemplateInput({category:"FINANCE"}).category,"FINANCE");
 const source={email_template_id:"id",tenant_fk:"tenant",name:"N",subject:"S",body_html:"  <p>{{contact_name}}</p>\n",body_text:" Text\n",status:"READY",category:"FINANCE",is_default:true};
 assert.deepEqual(duplicateTemplateData(source),{name:"N (copy)",subject:"S",body_html:source.body_html,body_text:source.body_text,category:"FINANCE",status:"DRAFT",is_default:false});
 assert.equal([...duplicateTemplateData({...source,name:"界".repeat(191)}).name].length,191);
 assert.throws(()=>duplicateTemplateData(null),e=>e.status===404);
});

test("ready visual document must contain real content even if generated HTML is non-empty",async()=>{
 const {renderVisualBlocks}=await import("../src/lib/visualTemplate.js");
 for(const blocks of [[],[{type:"divider"}],[{type:"paragraph",text:"  "}]]) {
  const body=renderVisualBlocks(blocks);
  assert.throws(()=>resolveTemplateWrite({name:"Visual",subject:"Hello",...body,status:"READY"}),/Add message content/);
  assert.equal(resolveTemplateWrite({name:"Visual",subject:"Hello",...body,status:"DRAFT"}).status,"DRAFT");
 }
 const valid=renderVisualBlocks([{type:"paragraph",text:"Hi"}]);assert.equal(resolveTemplateWrite({name:"Visual",subject:"Hello",...valid,status:"READY"}).status,"READY");
});

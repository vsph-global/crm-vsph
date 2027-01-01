import test from "node:test";
import assert from "node:assert/strict";
import {BLOCK_TYPES,newVisualBlock,renderVisualBlocks,readVisualBlocks,templateSnapshot} from "../src/components/template/visualTemplate.js";
import * as backendModel from "../../backend/src/lib/visualTemplate.js";
import {createEmailTemplatesPreviewStore} from "../src/dev/emailTemplatesPreviewFixtures.js";
import {renderEmail} from "../../backend/src/lib/email-render.js";
import {prepareContactEmail} from "../../backend/src/lib/contact-email.js";

test("all eight block types round trip exactly; manually edited HTML/text stays source-only",()=>{
 const blocks=BLOCK_TYPES.map(([type])=>newVisualBlock(type));
 const output=renderVisualBlocks(blocks);
 assert.deepEqual(readVisualBlocks(output),blocks);
 assert.deepEqual(backendModel.renderVisualBlocks(blocks),output);
 assert.deepEqual(backendModel.readVisualBlocks(output),blocks);
 assert.equal(readVisualBlocks({...output,body_html:output.body_html+" "}),null);
 assert.equal(readVisualBlocks({...output,body_text:"edited"}),null);
 assert.equal(readVisualBlocks({body_html:"<p>custom</p>"}),null);
 assert.match(output.body_html,/<h1/);assert.match(output.body_html,/width="100%"/);
 assert.match(output.body_text,/https:\/\/vsph.in/);
});
test("visual blocks reject invalid URLs and unsupported content, escape authored text and bound output",()=>{
 const block={type:"paragraph",text:"<script>alert(1)</script> & café 😀"};
 const output=renderVisualBlocks([block]);assert.doesNotMatch(output.body_html,/<script>/);assert.match(output.body_html,/&lt;script&gt;/);assert.deepEqual(readVisualBlocks(output),[block]);
 for(const url of ["javascript:alert(1)","http://example.test","https://{{company_name}}","https://user:pass@example.test/"])assert.throws(()=>renderVisualBlocks([{type:"cta",text:"Open",url}]));
 assert.throws(()=>renderVisualBlocks([{type:"image",text:"",url:"https://example.test/image.png"}]));
 assert.throws(()=>renderVisualBlocks(Array.from({length:41},()=>block)));
 assert.throws(()=>renderVisualBlocks([{type:"paragraph",text:"{{unknown}}"}]));
 assert.throws(()=>renderVisualBlocks(Array.from({length:12},()=>({type:"paragraph",text:"x".repeat(5000)}))));
});
test("upgrade is a separate non-default draft; stale snapshot cannot overwrite or fork",async()=>{
 const store=createEmailTemplatesPreviewStore();const original=(await store.request("GET","/api/email-templates")).data.find(t=>t.is_default);
 const path="/api/email-templates/"+original.email_template_id,expected=templateSnapshot(original);
 const candidate={...renderVisualBlocks([newVisualBlock("paragraph")]),name:"Upgrade",subject:"Hello",category:original.category,expected,is_default:true,status:"READY"};
 const copy=(await store.request("POST",path+"/visual-upgrade",candidate)).data;assert.equal(copy.status,"DRAFT");assert.equal(copy.is_default,false);assert.notEqual(copy.email_template_id,original.email_template_id);
 assert.deepEqual((await store.request("GET",path)).data,original);
 assert.equal((await store.request("PUT",path,{subject:"Other edit",expected})).success,true);
 assert.equal((await store.request("POST",path+"/visual-upgrade",candidate)).success,false);
 assert.equal((await store.request("PUT",path,{subject:"Stale",expected})).success,false);
 assert.equal((await store.request("GET",path)).data.subject,"Other edit");
});
test("controlled personalization escapes HTML and strips editor metadata on both delivery paths",async()=>{
 const rendered=renderVisualBlocks([{type:"paragraph",text:"Hello {{contact_firstname}}"}]);const value="<img src=x> &";
 const campaign=renderEmail({subject:"Hi",bodyHtml:rendered.body_html,bodyText:rendered.body_text,contact:{contact_firstname:value}});
 const direct=await prepareContactEmail({draft:{to:"test@example.test",template_id:"id",template_vars:{contact_firstname:value}},user:{email:"sender@example.test",tenantFk:"tenant"},findTemplate:async()=>({...rendered,subject:"Hi",status:"READY"})});
 for(const result of [campaign,direct]){assert.doesNotMatch(result.html,/vsph-visual-v1|<img src=x>/);assert.match(result.html,/&lt;img src=x&gt; &amp;/);assert.match(result.text,/<img src=x> &/);}
});

test("campaign payload preserves authored plain text only for unchanged ready template",async()=>{
 const {campaignTemplateBody}=await import("../src/components/template/campaignTemplateBody.js");
 const rendered=renderVisualBlocks([{type:"paragraph",text:"Hi {{contact_firstname}}"},{type:"cta",text:"Open",url:"https://vsph.in/"}]);
 const template={...rendered,email_template_id:"ready",status:"READY"};const templates=[template,{...template,email_template_id:"draft",status:"DRAFT"}];
 assert.deepEqual(campaignTemplateBody(templates,"ready",rendered.body_html),rendered);
 assert.deepEqual(campaignTemplateBody(templates,"draft",rendered.body_html),{body_html:rendered.body_html});
 assert.deepEqual(campaignTemplateBody(templates,"ready","<p>Edited</p>"),{body_html:"<p>Edited</p>"});
 const output=renderEmail({subject:"Hi",bodyHtml:rendered.body_html,contact:{contact_firstname:"<img src=x>"}});
 assert.match(output.html,/&lt;img src=x&gt;/);assert.doesNotMatch(output.html,/vsph-visual-v1|<img src=x>/);assert.match(output.text,/Open: https:\/\/vsph.in\//);
 const modified=renderEmail({subject:"Hi",bodyHtml:rendered.body_html+" ",bodyText:"Manual text"});
 assert.doesNotMatch(modified.html,/vsph-visual-v1/);assert.equal(modified.text,"Manual text");
});

// The default image belongs to CRM, but v1 records containing the former
// root URL must remain byte-stable and editable.
test("new visual images use CRM-owned logo; existing image blocks remain byte-stable",()=>{
 const current=newVisualBlock("image");
 assert.equal(current.url,"https://app.vsph.in/crm/vsph-logo-email.png");
 assert.deepEqual(backendModel.newVisualBlock("image"),current);
 const legacy={...current,url:"https://app.vsph.in/vsph-logo-email.png"};
 for(const model of [{renderVisualBlocks,readVisualBlocks},backendModel]){
  const stored=model.renderVisualBlocks([legacy]);
  assert.deepEqual(model.readVisualBlocks(stored),[legacy]);
  assert.deepEqual(model.renderVisualBlocks(model.readVisualBlocks(stored)),stored);
 }
});

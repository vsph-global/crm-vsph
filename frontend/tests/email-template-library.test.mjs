import test from "node:test";
import assert from "node:assert/strict";
import {filterTemplates,formatTemplateDate} from "../src/components/template/templateLibrary.js";
import {createEmailTemplatesPreviewStore} from "../src/dev/emailTemplatesPreviewFixtures.js";
const records=[{email_template_id:"a",name:"Zulu",subject:"Welcome",is_default:true,updated_at:"2026-11-01T00:00:00Z"},{email_template_id:"b",name:"Alpha",subject:"Invoice",updated_at:"2026-12-01T00:00:00Z"},{email_template_id:"c",name:"Beta",subject:null,updated_at:null}];
test("search by name or subject, trim, preserve original and sort",()=>{
 const ids=items=>items.map(t=>t.email_template_id);
 assert.deepEqual(ids(filterTemplates(records,{search:" INVOICE "})),["b"]);
 assert.deepEqual(ids(filterTemplates(records,{search:"zULu"})),["a"]);
 assert.deepEqual(ids(filterTemplates(records,{sort:"name"})),["b","c","a"]);
 assert.deepEqual(ids(filterTemplates(records,{sort:"updated"})),["b","a","c"]);
 assert.deepEqual(ids(filterTemplates(records,{onlyDefault:true})),["a"]);
 assert.deepEqual(ids(records),["a","b","c"]);assert.equal(formatTemplateDate(null),"—");
});
test("preview fixture CRUD, default uniqueness, reset and fail closed",async()=>{
 const s=createEmailTemplatesPreviewStore();const initial=(await s.request("GET","/api/email-templates")).data;assert.equal(initial.length,17);
 const payload={name:"New",subject:"Test",body_html:"<p>Hi</p>",body_text:"Hi",is_default:true};
 const created=await s.request("POST","/api/email-templates",payload);assert.equal(created.success,true);
 const list=(await s.request("GET","/api/email-templates")).data;assert.equal(list.filter(t=>t.is_default).length,1);
 const id=created.data.email_template_id;assert.equal((await s.request("PUT","/api/email-templates/"+id,{...payload,name:"Edited"})).data.name,"Edited");
 assert.equal((await s.request("DELETE","/api/email-templates/"+id)).success,true);
 await assert.rejects(s.request("POST","/api/emails/send",{}),/Outside/);
 assert.equal((await createEmailTemplatesPreviewStore().request("GET","/api/email-templates")).data.length,17);
});
test("empty, error/retry, write failure and viewer fixtures",async()=>{
 const s=createEmailTemplatesPreviewStore({empty:true,failFirst:true,failSave:true});assert.equal((await s.request("GET","/api/email-templates")).success,false);assert.deepEqual((await s.request("GET","/api/email-templates")).data,[]);
 assert.equal((await s.request("POST","/api/email-templates",{})).message,"Simulated preview failure");
 const v=createEmailTemplatesPreviewStore({viewer:true});assert.equal((await v.request("DELETE","/api/email-templates/preview-template-1")).success,false);
});

test("draft fixtures remain hidden from delivery lists until promoted",async()=>{
 const store=createEmailTemplatesPreviewStore({drafts:true});
 const list=await store.request("GET","/api/email-templates");assert.ok(list.data.every(t=>t.status==="READY"));
 const all=await store.request("GET","/api/email-templates?include_drafts=1");assert.equal(all.data.filter(t=>t.status==="DRAFT").length,2);
 const created=await store.request("POST","/api/email-templates",{status:"DRAFT"});assert.equal(created.success,true);assert.equal(created.data.name,"Untitled template");
 const id=created.data.email_template_id;assert.equal((await store.request("PUT","/api/email-templates/"+id,{status:"READY"})).success,false);
 assert.equal((await store.request("PUT","/api/email-templates/"+id,{is_default:true})).success,false);
 assert.equal((await store.request("PUT","/api/email-templates/"+id,{status:"READY",subject:"S",body_html:"<p>Hi</p>"})).success,true);
 assert.ok((await store.request("GET","/api/email-templates")).data.some(t=>t.email_template_id===id));
});

test("category filters compose with draft status and duplication preserves source",async()=>{
 const store=createEmailTemplatesPreviewStore();const rows=(await store.request("GET","/api/email-templates?include_drafts=1")).data;
 assert.equal(filterTemplates(rows,{category:"FINANCE"}).length,1);
 const original=rows.find(t=>t.is_default);const copy=(await store.request("POST","/api/email-templates/"+original.email_template_id+"/duplicate",{})).data;
 assert.notEqual(copy.email_template_id,original.email_template_id);assert.equal(copy.status,"DRAFT");assert.equal(copy.is_default,false);assert.equal(copy.category,original.category);assert.equal(copy.body_html,original.body_html);assert.equal(copy.body_text,original.body_text);
 assert.equal(filterTemplates([...rows,copy],{status:"DRAFT",category:original.category}).length,1);
});

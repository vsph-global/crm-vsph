import test from "node:test";
import assert from "node:assert/strict";
import {templateDraft,templateErrors,insertTemplateVariable} from "../src/components/template/templateDraft.js";
test("template draft preserves HTML and text independently and excludes identity",()=>{
  assert.deepEqual(templateDraft({email_template_id:"original",name:"Name",subject:"Subject",body_html:"<p>Hello</p>",body_text:"Hello",is_default:true}),{name:"Name",subject:"Subject",body_html:"<p>Hello</p>",body_text:"Hello",is_default:true,category:"UNCATEGORIZED"});
  assert.equal(templateDraft().is_default,false);
});
test("name subject and HTML required; plain text optional",()=>{
  assert.deepEqual(Object.keys(templateErrors(templateDraft())),["name","subject","body_html"]);
  assert.deepEqual(templateErrors({...templateDraft(),name:"N",subject:"S",body_html:"<p>Hi</p>"}),{});
});
test("variable insertion replaces selection without altering other source",()=>{
  assert.equal(insertTemplateVariable("<p>Hello name!</p>","{{contact_name}}",9,13),"<p>Hello {{contact_name}}!</p>");
  assert.equal(insertTemplateVariable("Hi ","{{employee_name}}",3,3),"Hi {{employee_name}}");
});

import {searchTemplateVariables} from "../src/components/template/templateVariables.js";
test("variable reference groups all ten supported placeholders and searches names, keys and groups",()=>{
 assert.equal(searchTemplateVariables().flatMap(group=>group.items).length,10);
 assert.deepEqual(searchTemplateVariables(" {{contact_name}} ").flatMap(group=>group.items),[["contact_name","Contact Full Name"]]);
 assert.equal(searchTemplateVariables("sender").flatMap(group=>group.items).length,2);
 assert.equal(searchTemplateVariables("not-a-variable").length,0);
});

import {readTemplateHtml,templateExportName} from "../src/components/template/templateReuse.js";
test("HTML import validates encoding, extension and byte bound and preserves source",async()=>{
 const html="\uFEFF<!doctype html>\r\n<p>Hi {{contact_name}} &amp; नमस्ते</p>\n";
 assert.equal(await readTemplateHtml(new File([html],"original.html")),html);
 await assert.rejects(readTemplateHtml(new File(["x"],"bad.txt")),/Choose/);
 await assert.rejects(readTemplateHtml(new File(["x".repeat(65536)],"big.html")),/exceeds/);
 await assert.rejects(readTemplateHtml(new File([new Uint8Array([255])],"bad.htm")),/UTF-8/);
 assert.equal(templateExportName("../a/b"),"_a_b.html");
});

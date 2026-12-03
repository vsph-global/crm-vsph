import test from "node:test";
import assert from "node:assert/strict";
import {prepareTemplatePreview,SAMPLE_TEMPLATE_VALUES} from "../src/components/template/templatePreviewData.js";
test("synthetic personalization is deterministic, preserves source and reports unknown placeholders",()=>{
 const record={subject:"Hello {{contact_name}}",body_html:"<p>{{employee_name}} {{missing}} {{constructor}}</p>",body_text:"{{contact_email}}"};
 const sample=prepareTemplatePreview(record);
 assert.equal(sample.subject,"Hello Alex Morgan");assert.equal(sample.text,SAMPLE_TEMPLATE_VALUES.contact_email);assert.deepEqual(sample.unknown,["missing","constructor"]);assert.match(sample.html,/Demo Sender/);
 const raw=prepareTemplatePreview(record,"raw");assert.equal(raw.subject,record.subject);assert.equal(raw.html,record.body_html);assert.equal(raw.text,record.body_text);assert.equal(record.subject,"Hello {{contact_name}}");
});
test("empty and scaffolded previews, fallback and resource limits",()=>{
 assert.equal(prepareTemplatePreview({}).empty,true);
 const scaffold=prepareTemplatePreview({body_html:"<table><tr><td>VSPH</td></tr></table>"});assert.equal(scaffold.empty,false);assert.equal(scaffold.generatedText,true);assert.match(scaffold.text,/VSPH/);
 assert.throws(()=>prepareTemplatePreview({body_html:"x".repeat(1024*1024+1)}),/too large/);
 assert.throws(()=>prepareTemplatePreview({body_html:"{{contact_name}}".repeat(4097)}),/too many placeholders/);
});

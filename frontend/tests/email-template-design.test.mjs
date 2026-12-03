import test from "node:test";
import assert from "node:assert/strict";
import {emailTemplates,emailTemplateStarterExamples} from "../../backend/src/lib/email-templates.js";
import {redesignedBuiltIns,redesignedStarters} from "../src/dev/redesignedEmailTemplateFixtures.js";
import {createEmailTemplatesPreviewStore} from "../src/dev/emailTemplatesPreviewFixtures.js";
import {prepareTemplatePreview} from "../src/components/template/templatePreviewData.js";
test("DEV catalog matches canonical seed source byte for byte",async()=>{
 assert.deepEqual(redesignedBuiltIns,emailTemplates);assert.deepEqual(redesignedStarters,emailTemplateStarterExamples);
 const store=createEmailTemplatesPreviewStore({starters:true});const list=(await store.request("GET","/api/email-templates?include_drafts=1")).data;assert.equal(list.length,19);
 for(const t of [...emailTemplates,...emailTemplateStarterExamples]){const row=list.find(r=>r.name===t.name);assert.equal(row.body_html,t.html);assert.equal(row.body_text,t.text);const result=prepareTemplatePreview(row);assert.deepEqual(result.unknown,[]);assert.match(result.html,/Hello Alex,/);assert.match(result.text,/Hello Alex,/);}
 assert.equal(list.filter(r=>r.status==="DRAFT").length,2);assert.equal((await store.request("GET","/api/email-templates")).data.length,17);
});

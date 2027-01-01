import test from "node:test";
import assert from "node:assert/strict";
import {emailTemplates,emailTemplateStarterExamples,btn,fluidTemplateHtml} from "../src/lib/email-templates.js";
import {renderEmail} from "../src/lib/email-render.js";
import {prepareContactEmail} from "../src/lib/contact-email.js";
import {TEMPLATE_CATEGORIES} from "../src/lib/templateLifecycle.js";
const names=["Welcome New Client","Follow Up","Meeting Request","Meeting Confirmation","Invoice / Payment Reminder","Project Update","Task Assignment","Account Created","Password Reset","Thank You","Introduction / Cold Outreach","Proposal / Quote","Contract / Agreement","Feedback Request","Newsletter / Update"];
const catalog=[...emailTemplates,...emailTemplateStarterExamples];
test("all fifteen seed identities and a single default are retained; starters are separate",()=>{
 assert.deepEqual(emailTemplates.map(t=>t.name),names);assert.equal(emailTemplateStarterExamples.length,2);assert.equal(emailTemplates.filter(t=>t.is_default).length,1);assert.equal(emailTemplates.find(t=>t.is_default).name,"Welcome New Client");
 assert.ok(catalog.every(t=>TEMPLATE_CATEGORIES.includes(t.category)&&Buffer.byteLength(t.html)<65535&&Buffer.byteLength(t.text)<65535));
});
test("catalog uses fluid presentation tables, inline styling, and safe intent-specific destinations",()=>{
 for(const t of catalog){assert.match(t.html,/<table role="presentation" width="100%"/);assert.match(t.html,/<h1 style=/);assert.match(t.html,/src="https:\/\/app\.vsph\.in\/crm\/vsph-logo-email\.png" alt="VSPH" width="200"/);assert.match(t.html,/color:#bfcddd/);assert.match(t.html,/color:#9bc9ff;text-decoration:underline/);assert.doesNotMatch(t.html,/src="https:\/\/app\.vsph\.in\/vsph-logo-email\.png"/);assert.doesNotMatch(t.html,/max-width:600px|box-shadow|<script|<form|<iframe/i);for(const [,href] of t.html.matchAll(/href="([^"]+)"/g)){assert.ok(["https://vsph.in/","https://app.vsph.in/"].includes(href));assert.ok(t.text.includes(href));}}
 assert.equal(emailTemplates.filter(t=>t.html.includes("href=")).length,15);const reset=emailTemplates.find(t=>t.name==="Password Reset");assert.doesNotMatch(reset.html,/>Open CRM<|>Explore VSPH<|>Visit VSPH</);assert.match(reset.text,/does not contain a password-reset link/);assert.throws(()=>btn("bad","javascript:alert(1)"));
});
test("legacy 600px card templates are upgraded to a full-width layout",()=>{
 const legacy='<body style="background:#f1f5f9;"><table><tr><td align="center" style="padding:20px;"><table style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 10px 25px -5px rgba(0, 0, 0, 0.1);"><tr><td>Hello</td></tr></table></td></tr></table></body>';
 const fluid=fluidTemplateHtml(legacy);
 assert.doesNotMatch(fluid,/max-width:600px|box-shadow|border-radius:12px|padding:20px|#f1f5f9/);
 assert.match(fluid,/width:100%;background:#ffffff;/);
 assert.match(fluid,/Hello/);
 assert.equal(fluidTemplateHtml(emailTemplates[0].html),emailTemplates[0].html);
});

test("contact and campaign render every design with equivalent visible plain text",async()=>{
 const contact={contact_firstname:"Alex",contact_lastname:"Morgan",email:"alex@example.invalid"};const sender={name:"Demo Sender",email:"sender@example.invalid"};
 for(const t of catalog){const campaign=renderEmail({subject:t.subject,bodyHtml:t.html,bodyText:t.text,contact,sender,companyName:"Demo Company"});const direct=await prepareContactEmail({draft:{to:contact.email,template_id:"synthetic",template_vars:{contact_firstname:"Alex",contact_lastname:"Morgan",contact_name:"Alex Morgan",contact_email:contact.email,employee_name:sender.name,employee_email:sender.email,company_name:"Demo Company"}},user:{email:sender.email,tenantFk:"test"},findTemplate:async()=>({subject:t.subject,body_html:t.html,body_text:t.text,status:"READY"})});
 assert.equal(direct.subject,campaign.subject);assert.equal(direct.html,campaign.html);assert.equal(direct.text,campaign.text);assert.doesNotMatch(campaign.html+campaign.text,/\\{\\{\\w+\\}\\}/);assert.match(campaign.html,/Hello Alex,/);assert.match(campaign.text,/Hello Alex,/);for(const paragraph of campaign.text.split("\n\n").slice(0,-2)){if(paragraph.includes("https://"))continue;assert.ok(campaign.html.includes(paragraph.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")),t.name+": "+paragraph);}}
});


test("shared notification button preserves configured sign-in and token URLs while rejecting unsafe destinations",()=>{
 const tokenUrl="https://crm.example.test/accept-invite?token=abc%20123&source=mail";
 assert.ok(btn("Activate & sign in",tokenUrl).includes('href="https://crm.example.test/accept-invite?token=abc%20123&amp;source=mail"'));
 assert.ok(btn("Activate & sign in",tokenUrl).includes("Activate &amp; sign in"));
 for(const url of ["https://example.test/login","http://localhost:5173/v2/login/client","http://127.0.0.1:5173/accept-invite?token=synthetic"]){assert.ok(btn("Open",url).includes('href="'+url+'"'));}
 for(const url of ["javascript:alert(1)","data:text/html,evil","//evil.example","http://evil.example/login","https://user:pass@example.test/","https://example.test/\nlogin"]){assert.throws(()=>btn("Open",url));}
});

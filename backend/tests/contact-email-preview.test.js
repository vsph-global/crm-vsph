import test from "node:test";
import assert from "node:assert/strict";
import { prepareContactEmail } from "../src/lib/contact-email.js";

const user = { email: "sender@example.test", name: "Sender", tenantFk: "tenant-a", tenantName: "Example" };
const to = "customer@example.test";

test("custom contact email stays plain text, with literal HTML and whitespace preserved", async () => {
  const draft = { to, subject: "  Hello  ", body: "<b>Literal</b>\nNext line", attachments: [{ filename: "ignored.txt" }] };
  assert.deepEqual(await prepareContactEmail({ draft, user, findTemplate: () => assert.fail("Unexpected lookup") }),
    { from: user.email, to, subject: "Hello", text: draft.body });
});

test("template preview and delivery share the tenant-scoped personalized envelope", async () => {
  const draft = { to, template_id: "template-a", template_vars: { contact_firstname: "Alex", contact_email: to, current_date: "2026-11-30" } };
  const findTemplate = async query => {
    assert.deepEqual(query, { where: { email_template_id: "template-a", tenant_fk: "tenant-a" } });
    return { subject: "Hi {{contact_firstname}}", body_html: "<p>Hi {{contact_firstname}} — {{employee_name}}</p>", body_text: "{{contact_email}}" };
  };
  const input = { draft, user, findTemplate };
  const preview = await prepareContactEmail(input);
  assert.deepEqual(preview, { from: user.email, to, subject: "Hi Alex", html: "<p>Hi Alex — Sender</p>", text: to });
  assert.deepEqual(await prepareContactEmail(input), preview);
});

test("a template outside the tenant or deleted is not rendered", async () => {
  await assert.rejects(prepareContactEmail({ draft: { to, template_id: "foreign" }, user, findTemplate: async () => null }),
    error => error.status === 404 && error.message === "Email template not found.");
});

test("invalid recipient, empty draft and malformed template variables fail without delivery", async () => {
  for (const draft of [{ to: "invalid", subject: "Hi", body: "Hi" }, { to, subject: " ", body: "Hi" }, { to, subject: "Hi", body: " " }, { to, template_id: "x", template_vars: null }]) {
    await assert.rejects(prepareContactEmail({ draft, user, findTemplate: () => assert.fail("Unexpected lookup") }), error => error.status === 400);
  }
});

test("oversized variables and malformed scalar values are rejected before lookup", async () => {
  for (const template_vars of [{contact_firstname:"x".repeat(2049)}, {contact_firstname:{toString:null}}, {contact_firstname:[]}, {to:42}]) {
    await assert.rejects(prepareContactEmail({draft:{to,template_id:"template-a",template_vars},user,findTemplate:()=>assert.fail("Unexpected lookup")}), error=>error.status===400 || error.status===413);
  }
  for (const draft of [{to,subject:{},body:"Hi"},{to,subject:"Hi",body:["Hi"]},{to,subject:"Hi",body:"界".repeat(350000)}]) {
    await assert.rejects(prepareContactEmail({draft,user,findTemplate:()=>assert.fail("Unexpected lookup")}), error=>error.status===400 || error.status===413);
  }
});

test("template expansion is bounded before a large rendered body is allocated", async () => {
  const draft={to,template_id:"template-a",template_vars:{contact_firstname:"x".repeat(2048)}};
  await assert.rejects(prepareContactEmail({draft,user,findTemplate:async()=>({subject:"Hi",body_html:"{{contact_firstname}}".repeat(513)})}),error=>error.status===413);
});

test("unknown placeholders never resolve inherited object properties", async () => {
  const result=await prepareContactEmail({draft:{to,template_id:"template-a"},user,findTemplate:async()=>({subject:"{{constructor}}",body_html:"{{toString}}"})});
  assert.equal(result.subject,"");
  assert.equal(result.html,"");
});

test("contact delivery rejects saved draft before rendering",async()=>{
 await assert.rejects(prepareContactEmail({draft:{to,template_id:"draft"},user,findTemplate:async()=>({status:"DRAFT",subject:"Hello",body_html:"<p>Hi</p>"})}),error=>error.status===409);
});

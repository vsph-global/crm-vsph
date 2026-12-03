import {test,expect} from "@playwright/test";
const url="/dev/email-templates-preview?clean=1";
test("flat library searches subjects, filters and sorts",async({page})=>{
 await page.goto(url);const table=page.getByRole("table",{name:"Email templates"});await expect(table).toBeVisible();
 await expect(table.getByRole("row")).toHaveCount(18);
 const canvas=page.locator(".crm-flat-email-template-canvas");await expect(canvas).toHaveCSS("background-color","rgb(248, 250, 252)");
 const list=page.locator(".et-list");await expect(list).toHaveCSS("border-top-width","0px");await expect(list).toHaveCSS("box-shadow","none");await expect(list).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
 await page.getByRole("searchbox",{name:"Search templates"}).fill("we value your feedback");await expect(table.getByRole("row")).toHaveCount(2);await expect(table.getByText("Feedback Request",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Clear search",exact:true}).click();await page.getByRole("button",{name:"Default",exact:true}).click();await expect(table.getByRole("row")).toHaveCount(2);
 await page.getByRole("button",{name:"All templates"}).click();await page.getByLabel("Sort templates").selectOption("name");await expect(table.locator("tbody tr").first()).toContainText("Account Created");
 await page.getByText("Variables",{exact:true}).click();await expect(page.getByText("{{contact_firstname}}",{exact:true})).toBeVisible();
});
test("error, empty, viewer and write isolation",async({page})=>{
 await page.goto(url+"&error=1");await expect(page.getByRole("alert")).toContainText("Unable to load templates");await page.getByRole("button",{name:"Retry"}).click();await expect(page.getByRole("table",{name:"Email templates"})).toBeVisible();
 await page.goto(url+"&empty=1");await expect(page.getByText("No templates yet")).toBeVisible();
 await page.goto(url+"&role=viewer");await expect(page.getByText("Welcome New Client",{exact:true})).toBeVisible();await expect(page.getByRole("button",{name:"New Template",exact:true})).toHaveCount(0);await expect(page.getByRole("button",{name:"Edit Welcome New Client"})).toHaveCount(0);
 await page.goto(url+"&failSave=1");await page.getByRole("button",{name:"New Template",exact:true}).click();const dialog=page.getByRole("dialog",{name:"New email template"});await dialog.getByLabel("Template name *",{exact:true}).fill("Synthetic new");await dialog.getByLabel("Subject *",{exact:true}).fill("Synthetic subject");await dialog.getByLabel("Email body (HTML) *",{exact:true}).fill("<p>Hi</p>");await dialog.getByRole("button",{name:"Create template"}).click();await expect(dialog.getByRole("alert")).toContainText("Simulated preview failure");await dialog.getByRole("button",{name:"Create template"}).click();await expect(page.getByText("Synthetic new",{exact:true})).toBeVisible();
 await expect(page.getByText("Synthetic subject",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Edit Synthetic new",exact:true}).click();
 const edit=page.getByRole("dialog",{name:"Edit template"});
 await edit.getByLabel("Subject *",{exact:true}).fill("Updated synthetic subject");
 await edit.getByRole("button",{name:"Update template"}).click();
 await expect(edit).toHaveCount(0);
 await expect(page.getByText("Updated synthetic subject",{exact:true})).toBeVisible();
 await expect(page.getByText("Synthetic subject",{exact:true})).toHaveCount(0);
 await page.reload();await expect(page.getByText("Synthetic new",{exact:true})).toHaveCount(0);
});
for(const width of [360,768,1440,1920])test("responsive flat workspace "+width,async({page})=>{
 await page.setViewportSize({width,height:800});await page.emulateMedia({reducedMotion:"reduce"});await page.goto(url+"&long=1");await expect(page.getByRole("table",{name:"Email templates"})).toBeVisible();
 const workspace=page.locator(".et-workspace");expect(await workspace.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await expect(page.getByRole("button",{name:"New Template",exact:true})).toHaveCSS("transition-duration","0s");
});

test("split and full-screen recipient preview preserve safe sample/raw and device modes",async({page})=>{
 await page.goto(url);const trigger=page.getByRole("button",{name:"Preview Welcome New Client",exact:true});await trigger.click();
 const dialog=page.getByRole("dialog",{name:"Full-screen recipient preview"});await expect(dialog).toBeVisible();
 await expect(dialog.getByRole("button",{name:"Close preview"})).toBeFocused();
 const frame=dialog.frameLocator("iframe");await expect(frame.getByText("Hello Alex,",{exact:true})).toBeVisible();
 await expect(dialog.locator("iframe")).toHaveAttribute("sandbox","");
 await dialog.getByRole("button",{name:"Raw variables",exact:true}).click();await expect(frame.getByText("Hello {{contact_firstname}},",{exact:true})).toBeVisible();
 await dialog.getByRole("button",{name:"Mobile",exact:true}).click();await expect(dialog.locator(".et-email-document")).toHaveAttribute("data-device","mobile");
 await dialog.getByRole("button",{name:"Plain text",exact:true}).click();await expect(dialog.locator("pre").filter({hasText:"Welcome aboard. We look forward to working with you."})).toBeVisible();
 await page.keyboard.press("Escape");await expect(dialog).toHaveCount(0);await expect(trigger).toBeFocused();
 await page.getByRole("group",{name:"Library view"}).getByRole("button",{name:"Preview",exact:true}).click();
 const picker=page.getByRole("navigation",{name:"Select a template to preview"});
 await picker.getByRole("button",{name:/Scaffolded example/}).click();
 const pane=page.getByRole("region",{name:"Recipient preview",exact:true});
 await expect(pane.frameLocator("iframe").getByRole("heading",{name:"Scaffolded example"})).toBeVisible();
 await page.getByRole("searchbox",{name:"Search templates"}).fill("Feedback Request");
 await expect(pane.getByRole("heading",{name:"Feedback Request"})).toBeVisible();
});
test("blank unsaved draft and partial content preview without saving",async({page})=>{
 await page.goto(url);await page.getByRole("button",{name:"New Template",exact:true}).click();
 const dialog=page.getByRole("dialog",{name:"New email template"});
 await dialog.getByRole("button",{name:"Preview draft"}).click();await expect(dialog.getByText("Empty email",{exact:true})).toBeVisible();
 await dialog.getByRole("button",{name:"Return to editing"}).click();
 await dialog.getByLabel("Email body (HTML) *",{exact:true}).fill("<h1>Draft content</h1><p>{{contact_name}}</p>");
 await dialog.getByRole("button",{name:"Preview draft"}).click();
 await expect(dialog.frameLocator("iframe").getByRole("heading",{name:"Draft content"})).toBeVisible();
 await expect(dialog.frameLocator("iframe").getByText("Alex Morgan",{exact:true})).toBeVisible();
 await dialog.getByRole("button",{name:"Return to editing"}).click();await expect(dialog.getByLabel("Email body (HTML) *",{exact:true})).toHaveValue("<h1>Draft content</h1><p>{{contact_name}}</p>");
 page.once("dialog",p=>p.accept());await dialog.getByRole("button",{name:"Cancel",exact:true}).click();await expect(dialog).toHaveCount(0);
});
test("preview blocks external resources and active markup, shows errors and blank states",async({page})=>{
 const external=[];await page.route("https://preview-probe.invalid/**",route=>{external.push(route.request().url());return route.abort();});
 await page.addInitScript(()=>{window.previewMessages=[];window.addEventListener("message",e=>{if(e.data==="unsafe-executed")window.previewMessages.push(e.data);});});
 await page.goto(url+"&view=preview&cases=1&role=viewer");
 const picker=page.getByRole("navigation",{name:"Select a template to preview"});const pane=page.getByRole("region",{name:"Recipient preview",exact:true});
 await picker.getByRole("button",{name:/Unsafe markup example/}).click();
 const frame=pane.frameLocator("iframe");await expect(frame.getByText("Safe visible message",{exact:true})).toBeVisible();
 await expect(frame.locator("script,form,iframe,meta[http-equiv=refresh]")).toHaveCount(0);
 await expect(frame.locator("a")).not.toHaveAttribute("href",/.+/);await expect(frame.locator("img")).not.toHaveAttribute("src",/.+/);
 await expect(pane.getByText(/Unrecognized placeholders retained/)).toBeVisible();
 expect(external).toEqual([]);expect(await page.evaluate(()=>window.previewMessages)).toEqual([]);
 await picker.getByRole("button",{name:/Oversized preview example/}).click();await expect(pane.getByRole("alert")).toContainText("too large");await pane.getByRole("button",{name:"Retry preview"}).click();await expect(pane.getByRole("alert")).toContainText("too large");
 await picker.getByRole("button",{name:/Blank preview example/}).click();await expect(pane.getByText("Empty email",{exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Edit template",exact:true})).toHaveCount(0);
});
test("split preview on mobile stays within workspace",async({page})=>{
 await page.setViewportSize({width:360,height:800});await page.emulateMedia({reducedMotion:"reduce"});await page.goto(url+"&view=preview");
 const pane=page.getByRole("region",{name:"Recipient preview",exact:true});await expect(pane.locator("iframe")).toBeVisible();
 await pane.getByRole("button",{name:"Mobile",exact:true}).click();
 expect(await page.locator(".et-workspace").evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
});

test("studio fills viewport and inserts variables into all three fields, with live preview",async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto(url);
 await page.getByRole("button",{name:"New Template",exact:true}).click();
 const dialog=page.getByRole("dialog",{name:"New email template"});await expect(dialog).toHaveCSS("width","1440px");await expect(dialog).toHaveCSS("background-color","rgb(248, 250, 252)");
 const subject=dialog.getByLabel("Subject *",{exact:true}),html=dialog.getByLabel("Email body (HTML) *",{exact:true}),plain=dialog.getByLabel("Plain text body (optional)",{exact:true});
 await dialog.getByLabel("Template name *",{exact:true}).fill("Studio example");
 await subject.fill("Hello NAME!");await subject.evaluate(el=>el.setSelectionRange(6,10));
 await dialog.getByRole("searchbox",{name:"Find a variable"}).fill("contact_name");
 await expect(dialog.getByRole("button",{name:"Copy Contact Full Name",exact:true})).toBeVisible();
 await expect(dialog.getByRole("button",{name:"Insert Contact Full Name",exact:true})).toHaveCount(1);
 await dialog.getByRole("button",{name:"Insert Contact Full Name",exact:true}).click();await expect(subject).toHaveValue("Hello {{contact_name}}!");await expect(subject).toBeFocused();
 await html.fill("<p>Hi NAME</p>");await html.evaluate(el=>el.setSelectionRange(6,10));
 await dialog.getByRole("button",{name:"Insert Contact Full Name",exact:true}).click();await expect(html).toHaveValue("<p>Hi {{contact_name}}</p>");
 await plain.fill("From ");await plain.evaluate(el=>el.setSelectionRange(5,5));
 await dialog.getByRole("searchbox",{name:"Find a variable"}).fill("employee_name");
 await dialog.getByRole("button",{name:"Insert Your Name (sender)",exact:true}).click();await expect(plain).toHaveValue("From {{employee_name}}");
 await dialog.getByRole("button",{name:"Live preview",exact:true}).click();
 const preview=dialog.getByRole("region",{name:"Draft recipient preview"});await expect(preview.frameLocator("iframe").getByText("Hi Alex Morgan",{exact:true})).toBeVisible();
 await html.fill("<h1>Latest unsaved edit</h1>");await expect(preview.frameLocator("iframe").getByRole("heading",{name:"Latest unsaved edit"})).toBeVisible();
 await expect(dialog.getByText("Unsaved changes",{exact:true})).toBeVisible();
 await dialog.getByRole("button",{name:"Create template"}).click();await expect(dialog).toHaveCount(0);
 await page.getByRole("button",{name:"Edit Studio example",exact:true}).click();
 const edit=page.getByRole("dialog",{name:"Edit template"});await expect(edit.getByLabel("Email body (HTML) *",{exact:true})).toHaveValue("<h1>Latest unsaved edit</h1>");await expect(edit.getByLabel("Plain text body (optional)",{exact:true})).toHaveValue("From {{employee_name}}");await edit.getByRole("button",{name:"Cancel",exact:true}).click();
});
test("studio variable search, explicit insertion target and mobile dirty guard",async({page})=>{
 await page.setViewportSize({width:360,height:800});await page.emulateMedia({reducedMotion:"reduce"});await page.goto(url);
 await page.getByRole("button",{name:"New Template",exact:true}).click();const dialog=page.getByRole("dialog",{name:"New email template"});
 const search=dialog.getByRole("searchbox",{name:"Find a variable"});await search.fill("does-not-exist");await expect(dialog.getByText("No matching variables.")).toBeVisible();
 await search.fill("company_name");await dialog.getByLabel("Insert variable into").selectOption("subject");await dialog.getByRole("button",{name:"Insert Company Name",exact:true}).click();await expect(dialog.getByLabel("Subject *",{exact:true})).toHaveValue("{{company_name}}");
 expect(await dialog.locator(".creation-body").evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await dialog.getByRole("button",{name:"Preview draft"}).click();await dialog.getByRole("button",{name:"Create template"}).click();await expect(dialog.getByLabel("Template name *",{exact:true})).toBeFocused();
 page.once("dialog",p=>p.dismiss());await dialog.getByRole("button",{name:"Cancel",exact:true}).click();await expect(dialog.getByLabel("Subject *",{exact:true})).toHaveValue("{{company_name}}");
 page.once("dialog",p=>p.accept());await page.keyboard.press("Escape");await expect(dialog).toHaveCount(0);
});

test("studio copy action does not insert or dirty the template",async({page,context})=>{
 await context.grantPermissions(["clipboard-read","clipboard-write"]);
 await page.goto(url);await page.getByRole("button",{name:"New Template",exact:true}).click();
 const dialog=page.getByRole("dialog",{name:"New email template"});
 await dialog.getByRole("button",{name:"Copy Contact Full Name",exact:true}).click();
 await expect(dialog.getByRole("button",{name:"Copy Contact Full Name",exact:true})).toHaveAttribute("title","Copied");
 expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe("{{contact_name}}");
 await expect(dialog.getByLabel("Email body (HTML) *",{exact:true})).toHaveValue("");
 await expect(dialog.getByText("No unsaved changes",{exact:true})).toBeVisible();
 await dialog.getByRole("button",{name:"Cancel",exact:true}).click();await expect(dialog).toHaveCount(0);
});

test("save incomplete draft, preview, validate promotion and mark ready",async({page})=>{
 await page.goto(url+"&drafts=1");await page.getByRole("button",{name:"Drafts",exact:true}).click();
 await expect(page.getByText("Blank draft",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"New Template",exact:true}).click();
 const dialog=page.getByRole("dialog",{name:"New email template"});
 await dialog.getByRole("button",{name:"Save draft",exact:true}).click();await expect(dialog).toHaveCount(0);
 await expect(page.getByText("Untitled template",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Preview Untitled template",exact:true}).click();
 const preview=page.getByRole("dialog",{name:"Full-screen recipient preview"});await expect(preview.getByText("Empty email",{exact:true})).toBeVisible();await preview.getByRole("button",{name:"Close preview"}).click();
 await page.getByRole("button",{name:"Edit Untitled template",exact:true}).click();
 const edit=page.getByRole("dialog",{name:"Edit template"});await edit.getByRole("button",{name:"Mark ready",exact:true}).click();await expect(edit.getByText("Enter a subject.",{exact:true})).toBeVisible();
 await edit.getByLabel("Subject *",{exact:true}).fill("Ready subject");await edit.getByLabel("Email body (HTML) *",{exact:true}).fill("<p>Ready</p>");
 await edit.getByRole("button",{name:"Mark ready",exact:true}).click();await expect(edit).toHaveCount(0);
 await expect(page.getByText("Untitled template",{exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"Ready",exact:true}).click();await expect(page.getByText("Untitled template",{exact:true})).toBeVisible();
});
test("default demotion requires explicit confirmation and clears default",async({page})=>{
 await page.goto(url);await page.getByRole("button",{name:"Edit Welcome New Client",exact:true}).click();
 const dialog=page.getByRole("dialog",{name:"Edit template"});page.once("dialog",p=>p.dismiss());await dialog.getByRole("button",{name:"Save draft",exact:true}).click();await expect(dialog.getByLabel("Set as default template")).toBeChecked();
 page.once("dialog",p=>p.accept());await dialog.getByRole("button",{name:"Save draft",exact:true}).click();await expect(dialog).toHaveCount(0);
 await page.getByRole("button",{name:"Drafts",exact:true}).click();await expect(page.getByText("Welcome New Client",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Default",exact:true}).click();await expect(page.getByText("No matching templates",{exact:true})).toBeVisible();
});

test("category filter, duplicate as draft and source export",async({page})=>{
 await page.goto(url);await page.getByLabel("Filter by category").selectOption("FINANCE");
 await expect(page.getByRole("table").getByRole("row")).toHaveCount(2);
 await expect(page.getByText("Invoice / Payment Reminder",{exact:true})).toBeVisible();
 await page.getByLabel("Filter by category").selectOption("all");
 await page.getByRole("button",{name:"More actions for Welcome New Client",exact:true}).click();
 await page.getByRole("button",{name:"Duplicate as draft",exact:true}).click();
 await expect(page.getByText("Welcome New Client (copy)",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Edit Welcome New Client (copy)",exact:true}).click();
 const dialog=page.getByRole("dialog",{name:"Edit template"});await expect(dialog.getByLabel("Category",{exact:true})).toHaveValue("ONBOARDING");
 await expect(dialog.getByLabel("Set as default template")).not.toBeChecked();
 const html=await dialog.getByLabel("Email body (HTML) *",{exact:true}).inputValue();
 const downloadPromise=page.waitForEvent("download");await dialog.getByRole("button",{name:"Export HTML",exact:true}).click();const download=await downloadPromise;
 const stream=await download.createReadStream();let chunks=[];for await(const chunk of stream)chunks.push(chunk);expect(Buffer.concat(chunks).toString("utf8")).toBe(html);
 await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
});
test("import source leaves subject and plain text intact and rejects invalid files",async({page})=>{
 await page.goto(url);await page.getByRole("button",{name:"New Template",exact:true}).click();
 const dialog=page.getByRole("dialog",{name:"New email template"});
 await dialog.getByLabel("Template name *",{exact:true}).fill("Imported example");await dialog.getByLabel("Subject *",{exact:true}).fill("Original subject");await dialog.getByLabel("Plain text body (optional)",{exact:true}).fill("Original text");
 const source="<p>Hello {{contact_name}}</p>\n";
 const input=dialog.getByLabel("Import HTML",{exact:true});
 await input.setInputFiles({name:"example.html",mimeType:"text/html",buffer:Buffer.from(source)});
 await expect(dialog.getByLabel("Email body (HTML) *",{exact:true})).toHaveValue(source);
 page.once("dialog",p=>p.accept());await input.setInputFiles({name:"invalid.txt",mimeType:"text/plain",buffer:Buffer.from("bad")});await expect(dialog.getByRole("alert")).toContainText("Choose an .html");
 await expect(dialog.getByLabel("Email body (HTML) *",{exact:true})).toHaveValue(source);
 await expect(dialog.getByLabel("Subject *",{exact:true})).toHaveValue("Original subject");await expect(dialog.getByLabel("Plain text body (optional)",{exact:true})).toHaveValue("Original text");
 await dialog.getByLabel("Category",{exact:true}).selectOption("MARKETING");await dialog.getByRole("button",{name:"Create template",exact:true}).click();await expect(dialog).toHaveCount(0);
 await page.getByLabel("Filter by category").selectOption("MARKETING");await expect(page.getByText("Imported example",{exact:true})).toBeVisible();
});


test("all redesigned built-ins and onboarding examples render inside the isolated preview",async({page})=>{
 const names=["Welcome New Client","Follow Up","Meeting Request","Meeting Confirmation","Invoice / Payment Reminder","Project Update","Task Assignment","Account Created","Password Reset","Thank You","Introduction / Cold Outreach","Proposal / Quote","Contract / Agreement","Feedback Request","Newsletter / Update"];
 await page.goto(url+"&starters=1");
 for(const name of names){
  await page.getByRole("button",{name:"Preview "+name,exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"Full-screen recipient preview"});
  const frame=dialog.frameLocator("iframe");
  await expect(frame.getByRole("heading",{level:1})).toBeVisible();
  await expect(frame.getByText("Hello Alex,",{exact:true})).toBeVisible();
  await expect(frame.locator("table").first()).toHaveAttribute("width","100%");
  await dialog.getByRole("button",{name:"Mobile",exact:true}).click();
  expect(await frame.locator("body").evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await dialog.getByRole("button",{name:"Plain text",exact:true}).click();
  await expect(dialog.locator("pre")).toContainText("Hello Alex,");
  await dialog.getByRole("button",{name:"Close preview"}).click();
 }
 for(const name of ["Employee onboarding starter","Organization onboarding starter"]){
  await page.getByRole("button",{name:"Preview "+name,exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"Full-screen recipient preview"});
  await expect(dialog.frameLocator("iframe").getByRole("heading",{level:1})).toBeVisible();
  await dialog.getByRole("button",{name:"Close preview"}).click();
 }
});

test("visual blocks create, persist, reopen and allow explicit source fallback",async({page})=>{
 await page.goto(url+"&visual=1");await page.getByRole("button",{name:"New Template",exact:true}).click();
 const dialog=page.getByRole("dialog",{name:"New email template"});
 await dialog.getByLabel("Template name *",{exact:true}).fill("Visual test");await dialog.getByLabel("Subject *",{exact:true}).fill("Visual subject");
 await dialog.getByRole("button",{name:"Visual editor",exact:true}).click();
 await dialog.getByLabel("Block 1 text",{exact:true}).fill("Visual heading");
 await dialog.getByLabel("Block type",{exact:true}).selectOption("cta");await dialog.getByRole("button",{name:"Add block",exact:true}).click();
 await dialog.getByLabel("Block 3 URL",{exact:true}).fill("javascript:alert(1)");await expect(dialog.getByRole("button",{name:"Create template",exact:true})).toBeDisabled();
 await dialog.getByLabel("Block 3 URL",{exact:true}).fill("https://vsph.in/");
 await expect(dialog.frameLocator("iframe").getByRole("heading",{name:"Visual heading"})).toBeVisible();
 await dialog.getByRole("button",{name:"Create template",exact:true}).click();await expect(dialog).toHaveCount(0);
 await page.getByRole("button",{name:"Edit Visual test",exact:true}).click();const edit=page.getByRole("dialog",{name:"Edit template"});
 await edit.getByRole("button",{name:"Visual editor",exact:true}).click();await expect(edit.getByLabel("Block 1 text",{exact:true})).toHaveValue("Visual heading");
 await edit.getByRole("button",{name:"HTML source",exact:true}).click();await expect(edit.getByLabel("Email body (HTML) *",{exact:true})).toHaveValue(/vsph-visual-v1/);
 await edit.getByRole("button",{name:"Cancel",exact:true}).click();
});
test("explicit upgrade previews before and after; original default remains and upgraded copy is draft",async({page})=>{
 await page.goto(url);await page.getByRole("button",{name:"Edit Welcome New Client",exact:true}).click();
 const dialog=page.getByRole("dialog",{name:"Edit template"});
 await dialog.getByRole("button",{name:"Visual editor",exact:true}).click();
 await expect(dialog.getByRole("region",{name:"Original template comparison"})).toBeVisible();
 await expect(dialog.getByRole("region",{name:"Draft recipient preview"})).toBeVisible();
 await expect(dialog.getByRole("button",{name:"Export original HTML",exact:true})).toBeVisible();
 page.once("dialog",d=>d.accept());await dialog.getByRole("button",{name:"Save upgraded copy as draft",exact:true}).click();await expect(dialog).toHaveCount(0);
 await page.getByRole("button",{name:"Drafts",exact:true}).click();await expect(page.getByText("Welcome New Client (visual draft)",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Default",exact:true}).click();await expect(page.getByText("Welcome New Client",{exact:true})).toBeVisible();
});
test("mobile visual editor and cancelled upgrade preserve original source",async({page})=>{
 await page.setViewportSize({width:360,height:800});await page.emulateMedia({reducedMotion:"reduce"});await page.goto(url);
 await page.getByRole("button",{name:"Edit Welcome New Client",exact:true}).click();
 const dialog=page.getByRole("dialog",{name:"Edit template"});
 const original=await dialog.getByLabel("Email body (HTML) *",{exact:true}).inputValue();
 await dialog.getByRole("button",{name:"Visual editor",exact:true}).click();
 await dialog.getByLabel("Block 1 text",{exact:true}).fill("A different draft");
 expect(await dialog.locator(".creation-body").evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 page.once("dialog",d=>d.accept());await dialog.getByRole("button",{name:"Return to original",exact:true}).click();
 await expect(dialog.getByLabel("Email body (HTML) *",{exact:true})).toHaveValue(original);
 await expect(dialog.getByLabel("Set as default template")).toBeChecked();
 await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
});

test("campaign composer preserves authored text, excludes drafts and blocks remote preview resources",async({page})=>{
 const external=[];await page.route("https://preview-probe.invalid/**",route=>{external.push(route.request().url());return route.abort();});
 await page.goto("/dev/campaigns-preview?clean=1&templateReview=1");
 await page.getByRole("button",{name:"New email",exact:true}).click();
 const select=page.locator("select").filter({has:page.locator('option[value="review-campaign-template"]')});
 await expect(select).toBeVisible();await expect(select.locator('option[value="review-draft-template"]')).toHaveCount(0);
 await select.selectOption("review-campaign-template");
 await page.getByRole("button",{name:"Preview",exact:true}).click();
 const iframe=page.locator('iframe[title="Email preview"]');await expect(iframe).toBeVisible();
 await expect(iframe).toHaveAttribute("sandbox","");await expect(iframe).toHaveAttribute("referrerpolicy","no-referrer");
 const frame=page.frameLocator('iframe[title="Email preview"]');await expect(frame.getByText("Safe campaign preview",{exact:true})).toBeVisible();
 await expect(frame.locator("img")).not.toHaveAttribute("src",/.+/);await expect(frame.locator("a")).not.toHaveAttribute("href",/.+/);
 await page.getByText("Plain-text version",{exact:true}).click();await expect(page.getByText("Authored campaign plain text",{exact:true})).toBeVisible();
 expect(external).toEqual([]);
});
for(const width of [360,768,1440,1920])test("release visual evidence "+width,async({page},testInfo)=>{
 await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:"reduce"});await page.goto(url);
 await expect(page.getByRole("table",{name:"Email templates"})).toBeVisible();
 await page.screenshot({path:testInfo.outputPath("library-"+width+".png"),animations:"disabled"});
 const trigger=page.getByRole("button",{name:"Preview Welcome New Client",exact:true});await trigger.click();
 const recipient=page.getByRole("dialog",{name:"Full-screen recipient preview"});await expect(recipient.frameLocator("iframe").getByRole("heading",{level:1})).toBeVisible();
 await page.screenshot({path:testInfo.outputPath("recipient-"+width+".png"),animations:"disabled"});
 await page.keyboard.press("Escape");await expect(trigger).toBeFocused();
 await page.getByRole("button",{name:"New Template",exact:true}).click();const studio=page.getByRole("dialog",{name:"New email template"});
 await studio.getByRole("button",{name:"Visual editor",exact:true}).click();await expect(studio.frameLocator("iframe").getByRole("heading",{name:"Your heading"})).toBeVisible();
 expect(await studio.locator(".creation-body").evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await page.screenshot({path:testInfo.outputPath("visual-studio-"+width+".png"),animations:"disabled"});
 page.once("dialog",d=>d.accept());await studio.getByRole("button",{name:"Cancel",exact:true}).click();await expect(studio).toHaveCount(0);
});

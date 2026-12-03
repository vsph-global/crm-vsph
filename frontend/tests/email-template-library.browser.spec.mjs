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
 await dialog.getByRole("button",{name:"Plain text",exact:true}).click();await expect(dialog.getByText("Welcome aboard. We look forward to working with you.",{exact:true})).toBeVisible();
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

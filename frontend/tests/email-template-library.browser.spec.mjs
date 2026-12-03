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

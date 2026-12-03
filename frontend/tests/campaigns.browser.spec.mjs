import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
const path="/dev/campaigns-preview";
test("workspace search, selection and paging; tabs use keyboard",async({page})=>{
  await page.goto(path);
  await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toBeVisible();
  await page.getByRole("checkbox",{name:"Select Enterprise outreach",exact:true}).check();
  await expect(page.getByText("1 selected",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Next page",exact:true}).click();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  await page.getByRole("searchbox",{name:"Search campaigns"}).fill("AMC");
  await expect(page.getByRole("button",{name:"AMC",exact:true})).toBeVisible();
  await expect(page.getByText("Page 1 of 1")).toBeVisible();
  await expect(page.getByText("1 selected",{exact:true})).toHaveCount(0);
  await page.getByRole("tab",{name:"Campaigns",exact:true}).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab",{name:"Email history"})).toHaveAttribute("aria-selected","true");
  await expect(page.getByText("Synthetic introduction",{exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Export page",exact:true})).toHaveCount(0);
});
test("empty, failure and restricted role",async({page})=>{
  await page.goto(path+"?error=1");
  await expect(page.getByText("Unable to load campaigns")).toBeVisible();
  await page.getByRole("button",{name:"Retry",exact:true}).click();
  await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toBeVisible();
  await page.goto(path+"?empty=1");
  await expect(page.getByText("No campaigns yet")).toBeVisible();
  await page.goto(path+"?readonly=1");
  await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"New campaign",exact:true})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"New email",exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Actions for Enterprise outreach",exact:true}).click();
  await expect(page.getByRole("button",{name:"View campaign",exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Edit campaign",exact:true})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Delete campaign",exact:true})).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button",{name:"Actions for Enterprise outreach",exact:true})).toBeFocused();
});
test("old delayed search cannot replace newer results",async({page})=>{
  await page.goto(path+"?holdSearch=1");
  await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toBeVisible();
  await page.evaluate(()=>{window.addEventListener("campaigns-preview-held",()=>{window.__campaignSearchHeld=true;},{once:true});});
  await page.getByRole("searchbox",{name:"Search campaigns"}).fill("enterprise");
  await page.waitForFunction(()=>window.__campaignSearchHeld===true);
  await page.getByRole("searchbox",{name:"Search campaigns"}).fill("AMC");
  await expect(page.getByRole("button",{name:"AMC",exact:true})).toBeVisible();
  await page.evaluate(()=>window.dispatchEvent(new Event("campaigns-preview-release")));
  await expect(page.getByRole("button",{name:"AMC",exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toHaveCount(0);
});
for(const width of [360,768,1440])test("campaign listing fits "+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(path+"?clean=1");
  await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toBeVisible();
  expect(await page.locator(".cm-page").evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
});

test("campaign detail opens and returns to the native list",async({page})=>{
  await page.goto(path);
  await page.getByRole("button",{name:"Enterprise outreach",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Enterprise outreach",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Back to campaigns",exact:true}).click();
  await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toBeVisible();
});

test("personal view, owner options, dates and sort work across the dataset",async({page})=>{
 await page.goto(path);
 await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"My campaigns",exact:true}).click();
 await expect(page.getByRole("button",{name:"My campaigns",exact:true})).toHaveAttribute("aria-pressed","true");
 await expect(page.getByRole("button",{name:"AMC",exact:true})).toHaveCount(0);
 await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"All campaigns",exact:true}).click();
 await page.getByRole("button",{name:"Filter",exact:true}).click();
 await page.getByRole("searchbox",{name:"Search owner options"}).fill("Alex");
 await expect(page.getByRole("option",{name:"Alex Example",exact:true})).toHaveCount(1);
 await page.getByRole("combobox",{name:"Filter by owner"}).selectOption("preview-owner-alex");
 await expect(page.getByRole("button",{name:"AMC",exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toHaveCount(0);
 await page.getByLabel("Created from",{exact:true}).fill("2026-11-27");
 await page.getByLabel("Created to",{exact:true}).fill("2026-11-27");
 await expect(page.getByText("Showing 1–1 of 1 campaigns",{exact:true})).toBeVisible();
 await page.getByLabel("Created from",{exact:true}).fill("2026-11-28");
 await expect(page.getByText("Invalid date range",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Reset filters",exact:true}).click();
 await page.getByRole("combobox",{name:"Sort campaigns"}).selectOption("created_asc");
 await expect(page.getByRole("button",{name:"Example campaign 28",exact:true})).toBeVisible();
 await expect(page.getByText("Page 1 of 2")).toBeVisible();
});
test("owner search matches across pages and clears prior selection",async({page})=>{
 await page.goto(path);
 await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toBeVisible();
 await page.getByRole("checkbox",{name:"Select Enterprise outreach",exact:true}).check();
 await page.getByRole("searchbox",{name:"Search campaigns"}).fill("Alex");
 await expect(page.getByRole("button",{name:"AMC",exact:true})).toBeVisible();
 await expect(page.getByText("1 selected",{exact:true})).toHaveCount(0);
 await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toHaveCount(0);
});

test("campaign relationship columns distinguish real zero, unavailable and restricted",async({page})=>{
 await page.goto(path);
 const first=page.getByRole("row").filter({has:page.getByRole("button",{name:"Enterprise outreach",exact:true})});
 await expect(first.locator('[aria-label="Contacts: 2"]')).toBeVisible();
 await expect(first.locator('[aria-label="Open opportunities: 1"]')).toBeVisible();
 const zero=page.getByRole("row").filter({has:page.getByRole("button",{name:"AMC",exact:true})});
 await expect(zero.locator('[aria-label="Contacts: 0"]')).toBeVisible();
 await page.goto(path+"?relationships=contacts");
 await expect(page.getByRole("columnheader",{name:"Contacts",exact:true})).toBeVisible();
 await expect(page.getByRole("columnheader",{name:"Open opportunities",exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"Enterprise outreach",exact:true}).click();
 await expect(page.getByRole("button",{name:"Contacts (2)",exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Opportunities (3)",exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"Contacts (2)",exact:true}).click();
 await expect(page.getByText("Demo Contact",{exact:true})).toBeVisible();
 await page.goto(path+"?relationships=unavailable");
 await expect(page.locator('[aria-label="Contacts: Unavailable"]').first()).toBeVisible();
 await page.goto(path+"?readonly=1");
 await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toBeVisible();
 await expect(page.getByRole("columnheader",{name:"Contacts",exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"Enterprise outreach",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Enterprise outreach",exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Contacts (2)",exact:true})).toHaveCount(0);
 await expect(page.getByRole("button",{name:"Activity",exact:true})).toHaveCount(0);
});

test("read-only campaign exports use exact page and selected scope with no relationship disclosure",async({page})=>{
 await page.goto(path+"?readonly=1");
 const select=page.getByRole("checkbox",{name:"Select Enterprise outreach",exact:true});await expect(select).toBeVisible();
 const fullExport=page.getByRole("button",{name:"Export page",exact:true});
 await fullExport.click();
 const [full]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"CSV (.csv)",exact:true}).click()]);
 expect(full.suggestedFilename()).toBe("campaigns-page-1.csv");
 const fullText=await readFile(await full.path(),"utf8");expect(fullText).toContain('"Name","Owner","Created"');expect(fullText).toContain("Enterprise outreach");expect(fullText).toContain("AMC");expect(fullText).not.toContain("Example campaign 21");expect(fullText).not.toContain("Open opportunities");expect(fullText).not.toContain('"Contacts"');
 await select.check();
 expect(await page.getByRole("checkbox",{name:"Select all campaigns on this page"}).evaluate(node=>node.indeterminate)).toBe(true);
 await expect(page.getByRole("button",{name:"Delete selected",exact:true})).toHaveCount(0);
 const selected=page.getByRole("button",{name:"Export selected",exact:true});await selected.click();await page.keyboard.press("Escape");await expect(selected).toBeFocused();await selected.click();
 const [xlsx]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Excel (.xlsx)",exact:true}).click()]);
 expect(xlsx.suggestedFilename()).toBe("campaigns-selected.xlsx");const bytes=await readFile(await xlsx.path());expect(bytes.readUInt32LE(0)).toBe(0x04034b50);expect(bytes.toString()).toContain("VSPH | Campaigns");expect(bytes.toString()).toContain("Enterprise outreach");expect(bytes.toString()).not.toContain("AMC");
 await selected.click();const [csv]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"CSV (.csv)",exact:true}).click()]);
 expect(csv.suggestedFilename()).toBe("campaigns-selected.csv");const data=await readFile(await csv.path(),"utf8");expect(data).toContain("Enterprise outreach");expect(data).not.toContain("AMC");
});
test("partial campaign deletion retains failed selection and retries",async({page})=>{
 await page.goto(path+"?failDelete=1");await page.getByRole("checkbox",{name:"Select Enterprise outreach",exact:true}).check();await page.getByRole("checkbox",{name:"Select AMC",exact:true}).check();
 page.once("dialog",dialog=>dialog.accept());await page.getByRole("button",{name:"Delete selected",exact:true}).click();
 await expect(page.getByText("Showing 1–20 of 27 campaigns",{exact:true})).toBeVisible();
 await expect(page.getByRole("checkbox",{name:"Select AMC",exact:true})).toBeChecked();await expect(page.getByText("1 selected",{exact:true})).toBeVisible();await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toHaveCount(0);
 page.once("dialog",dialog=>dialog.accept());await page.getByRole("button",{name:"Delete selected",exact:true}).click();
 await expect(page.getByText("Showing 1–20 of 26 campaigns",{exact:true})).toBeVisible();await expect(page.getByRole("button",{name:"AMC",exact:true})).toHaveCount(0);await expect(page.getByRole("button",{name:"Delete selected",exact:true})).toHaveCount(0);
});
test("detail deletion requires confirmation and returns to refreshed page",async({page})=>{
 await page.goto(path);await page.getByRole("button",{name:"Enterprise outreach",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Enterprise outreach",exact:true})).toBeVisible();
 const trigger=page.getByRole("button",{name:"Campaign actions",exact:true});await trigger.click();
 await page.keyboard.press("Escape");await expect(trigger).toBeFocused();await trigger.click();
 page.once("dialog",dialog=>dialog.accept());await page.getByRole("button",{name:"Delete Campaign",exact:true}).click();
 await expect(page.getByText("Showing 1–20 of 27 campaigns",{exact:true})).toBeVisible();await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toHaveCount(0);
});

test("history discovery, page export, and accessible detail retry",async({page})=>{
 await page.goto(path+"?historyError=1&detailError=1");
 await page.getByRole("tab",{name:"Email history",exact:true}).click();
 await expect(page.getByText("Unable to load email history",{exact:true})).toBeVisible();await page.getByRole("button",{name:"Retry history",exact:true}).click();
 await expect(page.getByText("Showing 1–20 of 24 emails",{exact:true})).toBeVisible();await page.getByRole("button",{name:"Next email page",exact:true}).click();await expect(page.getByText("Showing 21–24 of 24 emails",{exact:true})).toBeVisible();
 await page.getByRole("searchbox",{name:"Search email subjects"}).fill("introduction");
 await expect(page.getByText("Showing 1–1 of 1 emails",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Filters",exact:true}).click();await page.getByRole("searchbox",{name:"Filter email sender"}).fill("Demo");await page.getByRole("combobox",{name:"Filter email status"}).selectOption("FAILED");await page.getByLabel("Email created from",{exact:true}).fill("2026-11-28");await page.getByLabel("Email created to",{exact:true}).fill("2026-11-28");
 const subject=page.getByRole("button",{name:"Synthetic introduction",exact:true});await expect(subject).toBeVisible();
 await subject.click();const dialog=page.getByRole("dialog",{name:"Email details"});await expect(dialog).toBeVisible();await expect(dialog.getByText("Unable to load email details",{exact:true})).toBeVisible();await dialog.getByRole("button",{name:"Retry details",exact:true}).click();await expect(dialog.getByText("second@example.invalid",{exact:true})).toBeVisible();
 await page.keyboard.press("Escape");await expect(dialog).toHaveCount(0);await expect(subject).toBeFocused();
 await page.getByRole("button",{name:"Export history page",exact:true}).click();const [csv]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"CSV (.csv)",exact:true}).click()]);expect(csv.suggestedFilename()).toBe("email-history-page-1.csv");const data=await readFile(await csv.path(),"utf8");expect(data).toContain("Synthetic introduction");expect(data).not.toContain("Synthetic follow-up");expect(data).not.toContain("second@example.invalid");
 await page.getByRole("button",{name:"Export history page",exact:true}).click();const [xlsx]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Excel (.xlsx)",exact:true}).click()]);expect(xlsx.suggestedFilename()).toBe("email-history-page-1.xlsx");expect((await readFile(await xlsx.path())).toString()).toContain("VSPH | Email history");
});
for(const width of [360,768,1440])test("email history fits "+width,async({page})=>{
 await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:"reduce"});await page.goto(path+"?clean=1");
 await page.getByRole("tab",{name:"Email history",exact:true}).click();await expect(page.getByRole("button",{name:"Synthetic introduction",exact:true})).toBeVisible();
 expect(await page.locator(".cm-page").evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
 await page.getByRole("button",{name:"Synthetic introduction",exact:true}).click();await expect(page.getByRole("dialog",{name:"Email details"})).toBeVisible();await page.keyboard.press("Escape");
});
test("synthetic composer send with attachment refreshes history without real delivery",async({page})=>{
 await page.goto(path+"?mockSend=1");await page.getByRole("tab",{name:"Email history",exact:true}).click();await expect(page.getByRole("button",{name:"Synthetic introduction",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"New email",exact:true}).click();await page.getByPlaceholder("Subject",{exact:true}).fill("Synthetic attachment regression");await page.getByPlaceholder("Write your email. HTML is supported.").fill("<p>Test only</p>");
 await page.locator('input[type="file"]').setInputFiles({name:"sample.txt",mimeType:"text/plain",buffer:Buffer.from("hello")});await expect(page.getByText("sample.txt",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Send email",exact:true}).click();await page.getByRole("checkbox",{name:/Select all shown/}).check();await page.getByRole("button",{name:"Send to 1 contact",exact:true}).click();await expect(page.getByText("Confirm send",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Send to 1 contact",exact:true}).last().click();await expect(page.getByRole("button",{name:"Synthetic attachment regression",exact:true})).toBeVisible();await expect(page.getByText("Showing 1–20 of 25 emails",{exact:true})).toBeVisible();
});

for(const width of [360,768,1440,1920])test("campaign record workspace matches flat geometry at "+width,async({page})=>{
 await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:"reduce"});await page.goto(path+"?clean=1");
 await page.getByRole("button",{name:"Enterprise outreach",exact:true}).click();
 const workspace=page.locator(".crm-record-workspace");
 await expect(workspace.getByRole("heading",{name:"Enterprise outreach",exact:true})).toBeVisible();
 await expect(workspace).toHaveCSS("background-color","rgb(248, 250, 252)");
 await expect(page.locator(".crm-campaign-shell")).toHaveCSS("background-color","rgb(248, 250, 252)");
 const context=workspace.getByRole("complementary",{name:"Record context"});
 const body=await workspace.locator(".crm-record-body").boundingBox(),sidebar=await context.boundingBox();
 expect(body).not.toBeNull();expect(sidebar).not.toBeNull();
 if(width>=1024){expect(Math.abs(sidebar.width-300)).toBeLessThan(2);expect(sidebar.x).toBeGreaterThan(body.x);}else expect(Math.abs(sidebar.x-body.x)).toBeLessThan(2);
 const highlights=workspace.locator(".crm-record-highlights");
 await expect(highlights.locator(".crm-record-field")).toHaveCount(4);
 expect(await highlights.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length)).toBe(width>=1200?4:width<=640?2:3);
 const details=workspace.getByRole("button",{name:"Details",exact:true});
 const section=workspace.getByRole("button",{name:"Campaign information"});await expect(section).toHaveAttribute("aria-expanded","true");
 await section.click();await expect(section).toHaveAttribute("aria-expanded","false");await section.click();await expect(section).toHaveAttribute("aria-expanded","true");
 await details.focus();await page.keyboard.press("ArrowRight");await expect(workspace.getByRole("button",{name:"Contacts (2)",exact:true})).toBeFocused();
 await expect(workspace.getByText("Demo Contact",{exact:true})).toBeVisible();
 await page.keyboard.press("ArrowRight");await expect(workspace.getByRole("button",{name:"Opportunities (3)",exact:true})).toBeFocused();
 await expect(workspace.getByText("Demo opportunity 1",{exact:true})).toBeVisible();
 await page.keyboard.press("End");await expect(workspace.getByRole("button",{name:"Activity",exact:true})).toBeFocused();await expect(workspace.getByText("No activity yet",{exact:true})).toBeVisible();
 await page.keyboard.press("Home");await expect(details).toBeFocused();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 expect(await workspace.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();
 await workspace.getByRole("button",{name:"Back to campaigns"}).click();
 await expect(page.getByRole("button",{name:"Enterprise outreach",exact:true})).toBeVisible();
 await expect(page.locator(".crm-campaign-detail-host")).toHaveCount(0);
});
test("campaign detail distinguishes zero, unavailable and restricted relationships",async({page})=>{
 await page.goto(path+"?clean=1");await page.getByRole("button",{name:"AMC",exact:true}).click();
 const workspace=page.locator(".crm-record-workspace");
 await workspace.getByRole("button",{name:"Contacts (0)",exact:true}).click();await expect(workspace.getByText("No contacts linked to this campaign.",{exact:true})).toBeVisible();
 await workspace.getByRole("button",{name:"Opportunities (0)",exact:true}).click();await expect(workspace.getByText("No opportunities linked to this campaign.",{exact:true})).toBeVisible();
 await page.goto(path+"?clean=1&relationships=unavailable");await page.getByRole("button",{name:"Enterprise outreach",exact:true}).click();
 await workspace.getByRole("button",{name:"Contacts (Unavailable)",exact:true}).click();await expect(workspace.getByText("Contacts unavailable.",{exact:true})).toBeVisible();
 await workspace.getByRole("button",{name:"Opportunities (Unavailable)",exact:true}).click();await expect(workspace.getByText("Opportunities unavailable.",{exact:true})).toBeVisible();
 await page.goto(path+"?clean=1&readonly=1");await page.getByRole("button",{name:"Enterprise outreach",exact:true}).click();
 await expect(workspace.locator(".crm-record-highlights").getByText("Restricted",{exact:true})).toHaveCount(2);
 await expect(workspace.getByRole("button",{name:/^Contacts \(/})).toHaveCount(0);await expect(workspace.getByRole("button",{name:/^Opportunities \(/})).toHaveCount(0);
 await expect(workspace.getByRole("button",{name:"Activity",exact:true})).toHaveCount(0);
 await expect(workspace.getByRole("button",{name:"Edit Campaign",exact:true})).toHaveCount(0);await expect(workspace.getByRole("button",{name:"New Contact",exact:true})).toHaveCount(0);await expect(workspace.getByRole("button",{name:"Campaign actions",exact:true})).toHaveCount(0);
});
test("campaign detail existing forms open and cancel without writes",async({page})=>{
 await page.goto(path+"?clean=1");await page.getByRole("button",{name:"Enterprise outreach",exact:true}).click();
 await page.getByRole("button",{name:"New Contact",exact:true}).click();const contact=page.getByRole("dialog",{name:"New contact"});await expect(contact).toBeVisible();await contact.getByRole("button",{name:"Cancel",exact:true}).click();await expect(contact).toHaveCount(0);
 await page.getByRole("button",{name:"Edit Campaign",exact:true}).click();const edit=page.getByRole("dialog",{name:"Edit campaign"});await expect(edit).toBeVisible();await edit.getByRole("button",{name:"Cancel",exact:true}).click();await expect(edit).toHaveCount(0);
});

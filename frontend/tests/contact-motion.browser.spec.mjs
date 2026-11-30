import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

const url = "/dev/contact-preview";
const pageErrors=new WeakMap();
test.beforeEach(({page})=>{const errors=[];pageErrors.set(page,errors);page.on("pageerror",error=>errors.push(error.message));});
test.afterEach(({page})=>{expect(pageErrors.get(page)||[],"Uncaught application errors").toEqual([]);});
async function openActivity(page,label){
  await page.getByRole("button",{name:"Add activity",exact:true}).click();
  await page.getByRole("menuitem",{name:label,exact:true}).click();
  await expect(page.getByRole("dialog",{name:label,exact:true})).toBeVisible();
}
async function cancelActivity(page){
  await page.getByRole("dialog").getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Add activity",exact:true})).toBeFocused();
}
test("selection, clipboard, composer validation, persistence and rapid switches",async({page,context})=>{
  await context.grantPermissions(["clipboard-read","clipboard-write"]);
  await page.goto(url);
  await expect(page.getByRole("heading",{name:/Priya Anjali Kapoor/})).toBeVisible();
  await page.getByRole("button",{name:"Opportunities",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Linked opportunities"})).toBeVisible();
  await page.getByRole("button",{name:"Activity history",exact:true}).click();
  await expect(page.locator(".cw-workspace-switch-indicator")).toBeVisible();
  await page.getByRole("button",{name:"Copy Email",exact:true}).click();
  await expect(page.getByRole("button",{name:"Email copied",exact:true})).toBeVisible();
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe("priya.kapoor@meridian.example.com");
  await openActivity(page,"Log a call");
  await page.getByRole("button",{name:"Save call",exact:true}).click();
  await expect(page.getByText("Enter a call subject or outcome.",{exact:true})).toBeVisible();
  await page.getByLabel("Subject / outcome").fill("Motion test call");
  await page.getByLabel("Call notes").fill("Local fixture test notes");
  await cancelActivity(page);
  await openActivity(page,"Create task");
  await page.getByLabel("Task subject").fill("Separate task draft");
  await cancelActivity(page);
  await openActivity(page,"Log a call");
  await expect(page.getByLabel("Subject / outcome")).toHaveValue("Motion test call");
  await cancelActivity(page);
  await page.getByText("Slow requests",{exact:true}).click();
  await openActivity(page,"Log a call");
  await expect(page.getByLabel("Call notes")).toHaveValue("Local fixture test notes");
  await page.getByRole("button",{name:"Save call",exact:true}).click();
  await expect(page.getByRole("button",{name:"Saving…",exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Saving…",exact:true})).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("button",{name:"Saved",exact:true})).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Add activity",exact:true})).toBeFocused();
  await expect(page.locator(".cw-timeline-item[data-new=true]")).toContainText("Motion test call");
  await page.getByRole("button",{name:"Tasks",exact:true}).click();
  await page.getByRole("button",{name:"All activity",exact:true}).click();
  await expect(page.locator(".cw-timeline-item[data-new=true]")).toHaveCount(0);
  await expect(page.getByText("Motion test call",{exact:true})).toHaveCount(1);
});
test("failure preserves draft, tooltip dismisses, dialog exits and focus returns",async({page})=>{
  await page.goto(url);
  await expect(page.getByRole("heading",{name:/Priya Anjali Kapoor/})).toBeVisible();
  const copy=page.getByRole("button",{name:"Copy Email",exact:true});
  await copy.focus();
  await expect(page.getByRole("tooltip")).toHaveText("Copy Email");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await page.getByRole("button",{name:"Fail next write",exact:true}).click();
  await openActivity(page,"Log a call");
  await page.getByLabel("Subject / outcome").fill("Failed call");
  await page.getByLabel("Call notes").fill("Keep these notes");
  await page.getByRole("button",{name:"Save call",exact:true}).click();
  await expect(page.getByText("Simulated preview failure. Your data was not changed.")).toBeVisible();
  await expect(page.getByLabel("Call notes")).toHaveValue("Keep these notes");
  await cancelActivity(page);
  const edit=page.getByRole("button",{name:"Edit contact",exact:true});
  await edit.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("dialog").getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(edit).toBeFocused();
});
test("mobile, loading and reduced motion",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(url);
  await expect(page.getByRole("heading",{name:/Priya Anjali Kapoor/})).toBeVisible();
  await page.getByText("Slow requests",{exact:true}).click();
  await page.getByRole("button",{name:"Long content",exact:true}).click();
  await expect(page.getByText("Loading contact…",{exact:true})).toBeAttached();
  await expect(page.locator(".cw-skeleton-avatar")).toHaveCSS("animation-name","none");
  await expect(page.getByRole("heading",{name:/Montgomery-Richardson/})).toBeVisible();
  await expect(page.locator(".cw-workspace-switch-indicator")).toHaveCSS("transition-duration","0s");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
  await page.getByRole("button",{name:"View all contact details",exact:true}).click();
  await page.getByRole("button",{name:"Professional information",exact:true}).click();
  await expect(page.getByText("Executive Vice President of International Operations and Strategic Partnerships",{exact:true})).toBeVisible();
});

for (const reducedMotion of ["no-preference","reduce"]) {
  test(`dialog dismissal restores the real opener (${reducedMotion})`,async({page})=>{
    await page.emulateMedia({reducedMotion});
    await page.goto(url);
    await expect(page.getByRole("heading",{name:/Priya Anjali Kapoor/})).toBeVisible();
    const edit=page.getByRole("button",{name:"Edit contact",exact:true});
    const more=page.getByRole("button",{name:"More contact actions",exact:true});
    const dialog=page.getByRole("dialog");

    await edit.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(edit).toBeFocused();

    await edit.click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button",{name:"Close dialog",exact:true}).click();
    await expect(dialog).toHaveCount(0);
    await expect(edit).toBeFocused();

    await more.click();
    await page.getByRole("menuitem",{name:"Add to campaign",exact:true}).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
    await expect(dialog).toHaveCount(0);
    await expect(more).toBeFocused();

    await more.click();
    await page.getByRole("menuitem",{name:"Delete contact",exact:true}).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
    await expect(dialog).toHaveCount(0);
    await expect(more).toBeFocused();
  });
}

test("task completion is confirmed by API, persists across filters and preserves state on failure",async({page})=>{
  await page.goto(url);
  const row=page.locator(".cw-timeline-item").filter({has:page.getByRole("heading",{name:"Schedule product demonstration",exact:true})});
  const check=row.getByRole("checkbox",{name:"Complete task: Schedule product demonstration"});
  await expect(row.locator(".cw-task-status-trigger > span")).toHaveCSS("color","rgb(82, 100, 122)");
  await expect(check).not.toBeChecked();
  await expect(page.getByRole("button",{name:"Log call",exact:true})).toHaveCount(0);
  await openActivity(page,"Log a call");
  await expect(page.getByRole("button",{name:"Save call",exact:true}).locator(".cw-save-glyph")).toHaveCount(0);
  await expect(page.getByText("Recorded by Arjun Mehta",{exact:true})).toHaveCount(0);
  await cancelActivity(page);
  await page.getByRole("button",{name:"Fail next write",exact:true}).click();
  await check.click();
  await expect(row.getByRole("alert")).toContainText("Simulated preview failure");
  await expect(check).not.toBeChecked();
  await check.click();
  await expect(check).toBeChecked();
  await expect(row.locator(".cw-task-status-trigger > span")).toHaveCSS("color","rgb(26, 127, 55)");
  const disclosure=row.getByRole("button",{name:"Expand details: Schedule product demonstration"});
  await expect(disclosure).toHaveAttribute("aria-expanded","false");
  await disclosure.click();
  await expect(row.locator(".cw-completion-meta").filter({hasText:"Completed by"}).locator("dd")).toHaveText("Arjun Mehta");
  await expect(row).toHaveAttribute("data-completed","true");
  await page.getByRole("button",{name:"Calls",exact:true}).click();
  await page.getByRole("button",{name:"Tasks",exact:true}).click();
  await expect(check).toBeChecked();
  await check.click();
  await expect(check).not.toBeChecked();
  await expect(row.locator(".cw-task-status-trigger > span")).toHaveText("In progress");
  await expect(row.locator(".cw-completion-meta")).toHaveCount(0);
});

test("timeline groups by date and reveals individual nodes without changing task status",async({page})=>{
  await page.goto(url);
  const history=page.getByRole("region",{name:"Activity history"});
  await expect(history.locator(".cw-timeline-date")).toHaveText(["24 November 2026","23 November 2026"]);
  const task=history.locator(".cw-timeline-item").filter({has:page.getByRole("heading",{name:"Schedule product demonstration",exact:true})});
  const call=history.locator(".cw-timeline-item").filter({has:page.getByRole("heading",{name:"Technical requirements follow-up",exact:true})});
  const taskToggle=task.getByRole("button",{name:"Expand details: Schedule product demonstration"});
  const callToggle=call.getByRole("button",{name:"Expand details: Technical requirements follow-up"});
  await expect(taskToggle).toHaveAttribute("aria-expanded","false");
  await expect(task.getByText("Arrange a demonstration for the operations and IT teams.",{exact:true})).not.toBeVisible();
  await taskToggle.focus();
  await page.keyboard.press("Enter");
  await expect(task.getByText("Arrange a demonstration for the operations and IT teams.",{exact:true})).toBeVisible();
  await expect(task.locator(".cw-event-field dt")).toHaveText(["Assigned to","Created","Priority","Due date"]);
  await expect(callToggle).toHaveAttribute("aria-expanded","false");
  await callToggle.click();
  await expect(call.locator(".cw-event-field dt")).toHaveText(["Recorded by","Created"]);
  await expect(task.getByRole("checkbox")).not.toBeChecked();
  await expect(task.getByRole("button",{name:"Collapse details: Schedule product demonstration"})).toHaveAttribute("aria-expanded","true");
  await task.getByRole("button",{name:"Collapse details: Schedule product demonstration"}).click();
  await expect(task.locator(".cw-event-expand")).toHaveAttribute("aria-hidden","true");
  await expect(call.getByRole("button",{name:"Collapse details: Technical requirements follow-up"})).toHaveAttribute("aria-expanded","true");
  await page.getByRole("button",{name:"Tasks",exact:true}).click();
  await expect(history.locator(".cw-timeline-item")).toHaveCount(2);
  await expect(history.locator(".cw-timeline-date")).toHaveCount(0);
  await expect(history.locator(".cw-upcoming .cw-timeline-item")).toHaveCount(2);
});

test("full header disclosure, search and activity filters work together",async({page})=>{
  await page.goto(url);
  const history=page.getByRole("region",{name:"Activity history"});
  const row=history.locator(".cw-timeline-item").filter({has:page.getByRole("heading",{name:"Schedule product demonstration",exact:true})});
  const disclosure=row.getByRole("button",{name:"Expand details: Schedule product demonstration"});
  await disclosure.click({position:{x:12,y:15}});
  await expect(row.getByRole("button",{name:"Collapse details: Schedule product demonstration"})).toHaveAttribute("aria-expanded","true");
  await expect(history.locator(".cw-timeline-date").first()).toHaveCSS("display","flex");
  expect(await history.locator(".cw-timeline-date").first().evaluate(el=>getComputedStyle(el,"::after").content)).toBe("none");
  await history.getByRole("button",{name:"Filter",exact:true}).click();
  await history.locator(".cw-filter-option").filter({hasText:"Alphabetical (A–Z)"}).click();
  await expect(history.locator(".cw-timeline-date")).toHaveCount(0);
  await expect(history.locator(".cw-event-summary h3")).toHaveText(["Initial discovery call","Prepare technical proposal","Schedule product demonstration","Technical requirements follow-up"]);
  await history.locator(".cw-filter-option").filter({hasText:"Pending"}).click();
  await expect(history.locator(".cw-timeline-item")).toHaveCount(1);
  await history.locator(".cw-filter-priority .cw-filter-option").filter({hasText:"High"}).click();
  await expect(history.getByText("No matching activities")).toBeVisible();
  await history.getByRole("button",{name:"Reset filters"}).click();
  await page.keyboard.press("Escape");
  await history.getByRole("button",{name:"Search activities",exact:true}).click();
  await history.getByRole("searchbox",{name:"Search activities and notes"}).fill("Technical requirements follow-up");
  await expect(history.locator(".cw-timeline-item")).toHaveCount(1);
  await history.getByRole("button",{name:"Close search"}).click();
  await expect(history.locator(".cw-timeline-item")).toHaveCount(4);
});

test("status menu and task editor persist real changes independently of disclosure",async({page})=>{
  await page.goto(url);
  const history=page.getByRole("region",{name:"Activity history"});
  const row=history.locator(".cw-timeline-item").filter({has:page.getByRole("heading",{name:"Schedule product demonstration",exact:true})});
  await row.getByRole("button",{name:"Change status: Schedule product demonstration"}).click();
  await row.getByRole("menuitemradio",{name:"In progress",exact:true}).click();
  await expect(row.locator(".cw-task-status-trigger")).toHaveText("In progress");
  await expect(row.getByRole("button",{name:"Expand details: Schedule product demonstration"})).toHaveAttribute("aria-expanded","false");
  await row.getByRole("button",{name:"Expand details: Schedule product demonstration"}).click();
  await row.getByRole("button",{name:"Edit task",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"Edit task"});
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Task subject").fill("Revised product demonstration");
  await dialog.getByLabel("Description").fill("Revised notes");
  await dialog.getByLabel("Priority").selectOption("HIGH");
  await dialog.getByLabel("Assignee").selectOption("preview-user-2");
  await dialog.getByRole("button",{name:"Save changes"}).click();
  await expect(dialog).toHaveCount(0);
  const updated=history.locator(".cw-timeline-item").filter({has:page.getByRole("heading",{name:"Revised product demonstration",exact:true})});
  await expect(updated.getByText("Revised notes",{exact:true})).toBeVisible();
  await expect(updated.getByText("Maya Rao",{exact:true})).toBeVisible();
  await expect(updated.locator(".cw-task-status-trigger")).toHaveText("In progress");
  await expect(updated.getByRole("button",{name:"Edit task"})).toBeFocused();
  await updated.getByRole("button",{name:"Edit task"}).click();
  await dialog.getByLabel("Task subject").fill(" ");
  await dialog.getByRole("button",{name:"Save changes"}).click();
  await expect(dialog.getByRole("alert")).toHaveText("Enter a task subject.");
  await dialog.getByRole("button",{name:"Cancel"}).click();
  await expect(updated.getByRole("heading",{name:"Revised product demonstration"})).toBeVisible();
});

test("activity creation preserves filters and drafts and supports task and email dialogs",async({page})=>{
  await page.goto(url);
  const history=page.getByRole("region",{name:"Activity history"});
  await expect(page.getByRole("heading",{name:"Quick actions",exact:true})).toHaveCount(0);
  await history.getByRole("button",{name:"Search activities",exact:true}).click();
  const input=history.getByRole("searchbox",{name:"Search activities and notes"});
  await expect(input).toBeFocused();
  await expect(input).toHaveCSS("outline-width","1px");
  await expect(input).toHaveCSS("outline-offset","-1px");
  await input.fill("technical");
  await openActivity(page,"Create task");
  await page.getByLabel("Task subject").fill("New filtered task");
  await page.getByLabel("Description").fill("Retained notes");
  await cancelActivity(page);
  await openActivity(page,"Compose email");
  await expect(page.getByLabel("Recipient")).toHaveValue("priya.kapoor@meridian.example.com");
  await page.getByLabel("Subject",{exact:true}).fill("Email draft");
  await expect(page.getByText("Sends email through CRM. Sending does not create a timeline entry.")).toBeVisible();
  await cancelActivity(page);
  await openActivity(page,"Create task");
  await expect(page.getByLabel("Description")).toHaveValue("Retained notes");
  await page.getByLabel("Assignee",{exact:true}).selectOption("preview-user-2");
  await page.getByRole("dialog").getByRole("button",{name:"Create task",exact:true}).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(input).toHaveValue("technical");
  await expect(history.getByText(/Task created.*hidden by your current view/)).toBeVisible();
  await expect(history.getByRole("heading",{name:"New filtered task"})).toHaveCount(0);
  await history.getByRole("button",{name:"Close search"}).click();
  await expect(history.getByRole("heading",{name:"New filtered task"})).toBeVisible();
  await openActivity(page,"Compose email");
  await expect(page.getByLabel("Subject",{exact:true})).toHaveValue("Email draft");
  await cancelActivity(page);
});
test("activity toolbar keyboard navigation and reduced-motion mobile dialog",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(url);
  const history=page.getByRole("region",{name:"Activity history"});
  const add=history.getByRole("button",{name:"Add activity",exact:true});
  await add.focus();
  await page.keyboard.press("ArrowDown");
  await expect(history.getByRole("menuitem",{name:"Log a call"})).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(history.getByRole("menuitem",{name:"Create task"})).toBeFocused();
  await page.keyboard.press("Enter");
  const dialog=page.getByRole("dialog",{name:"Create task"});
  await expect(dialog).toBeVisible();
  await expect(page.getByLabel("Task subject")).toBeFocused();
  await expect(dialog).toHaveCSS("transition-duration","0s");
  expect(await dialog.evaluate(el=>el.getBoundingClientRect().width<=window.innerWidth)).toBeTruthy();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(add).toBeFocused();
  await history.getByRole("button",{name:"Filter",exact:true}).click();
  const newest=history.getByRole("radio",{name:"Newest first",exact:true});
  await newest.focus();
  await page.keyboard.press("ArrowDown");
  await expect(history.getByRole("radio",{name:"Oldest first",exact:true})).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(history.getByRole("button",{name:/Filter/})).toBeFocused();
});

test("contact audit keeps edit fields labelled and controls readable at narrow widths",async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto(url);
  await expect(page.getByRole("heading",{name:/Priya Anjali Kapoor/})).toBeVisible();
  const history=page.getByRole("region",{name:"Activity history"});
  await history.getByRole("button",{name:"Filter",exact:true}).click();
  const menu=history.locator(".cw-filter-menu");
  await expect(menu).toBeVisible();
  expect(await menu.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=window.innerWidth;})).toBeTruthy();
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"Edit contact",exact:true}).click();
  const dialog=page.getByRole("dialog");
  await expect(dialog.getByLabel("First name *",{exact:true})).toBeVisible();
  await dialog.getByLabel("First name *",{exact:true}).fill("");
  await dialog.getByRole("button",{name:/Save Contact/i}).click();
  await expect(dialog.getByText("Enter a first name.",{exact:true})).toBeVisible();
  await expect(dialog.getByLabel("First name *",{exact:true})).toHaveAttribute("aria-invalid","true");
  await expect(dialog.getByLabel("First name *",{exact:true})).toBeFocused();
  await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
});

test("workspace views keep contact context, activity state and deep links",async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto(url);
  const history=page.getByRole("region",{name:"Activity history",exact:true});
  const activity=page.getByRole("button",{name:"Activity history",exact:true});
  const opportunities=page.getByRole("button",{name:"Opportunities",exact:true});
  const identity=page.locator(".cw-record-grid > .cw-identity");
  const details=page.locator(".cw-record-grid > .cw-properties");
  await expect(history).toBeVisible();
  await expect(identity).toBeVisible();
  await expect(details).toBeVisible();
  const [i,a,p]=await Promise.all([identity.boundingBox(),history.boundingBox(),details.boundingBox()]);
  expect(Math.abs(i.y-a.y)).toBeLessThanOrEqual(2);
  expect(i.x+i.width).toBeLessThan(a.x);
  expect(Math.abs(p.y-(i.y+i.height)-12)).toBeLessThanOrEqual(2);
  await details.getByRole("button",{name:"View all contact details"}).click();
  await history.getByRole("button",{name:"Search activities"}).click();
  await history.getByRole("searchbox",{name:"Search activities and notes"}).fill("Schedule");
  await history.getByRole("button",{name:"Filter",exact:true}).click();
  await history.locator(".cw-filter-option").filter({hasText:"Oldest first"}).click();
  await page.keyboard.press("Escape");
  await history.getByRole("button",{name:"Expand details: Schedule product demonstration"}).click();
  await opportunities.click();
  await expect(opportunities).toHaveAttribute("aria-pressed","true");
  await expect(page.getByRole("heading",{name:"Linked opportunities"})).toBeVisible();
  await expect(page.getByText("Enterprise CRM Implementation",{exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Add activity"})).toHaveCount(0);
  await expect(identity).toBeVisible();
  await expect(details.getByRole("button",{name:"Hide additional contact details"})).toBeVisible();
  await expect(page).toHaveURL(/contact_view=opportunities/);
  await activity.click();
  await expect(history.getByRole("searchbox")).toHaveValue("Schedule");
  await expect(history.getByRole("button",{name:"Collapse details: Schedule product demonstration"})).toBeVisible();
  await history.getByRole("button",{name:/Filter/}).click();
  await expect(history.getByRole("radio",{name:"Oldest first"})).toBeChecked();
  await page.keyboard.press("Escape");
  await opportunities.click();
  await expect(page).toHaveURL(/contact_view=opportunities/);
  await page.reload();
  await expect(page.getByRole("heading",{name:"Linked opportunities"})).toBeVisible();
  await expect(details).toBeVisible();
  await page.getByRole("button",{name:"Activity history",exact:true}).click();
  await expect(page).not.toHaveURL(/contact_view=opportunities/);
  await page.setViewportSize({width:390,height:844});
  const [mi,ma,mp]=await Promise.all([identity.boundingBox(),history.boundingBox(),details.boundingBox()]);
  expect(mi.y+mi.height).toBeLessThan(ma.y);
  expect(ma.y+ma.height).toBeLessThan(mp.y);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
});

test("final craft pass preserves keyboard views, address rows and narrow toolbar bounds",async({page})=>{
  await page.setViewportSize({width:1024,height:768});
  await page.goto(url);
  const history=page.getByRole("region",{name:"Activity history",exact:true});
  const switcher=page.getByRole("group",{name:"Contact workspace views"});
  const details=page.locator(".cw-properties");
  await expect(history).toBeVisible();
  await expect(history.getByRole("heading",{name:"Activity history",exact:true})).toBeAttached();
  await switcher.getByRole("button",{name:"Activity history"}).focus();
  await page.keyboard.press("ArrowRight");
  await expect(switcher.getByRole("button",{name:"Opportunities"})).toBeFocused();
  await expect(switcher.getByRole("button",{name:"Opportunities"})).toHaveAttribute("aria-pressed","true");
  await page.keyboard.press("ArrowLeft");
  await expect(switcher.getByRole("button",{name:"Activity history"})).toBeFocused();
  await history.getByRole("button",{name:"Filter",exact:true}).click();
  const menu=history.locator(".cw-filter-menu");
  await expect(menu).toBeVisible();
  expect(await menu.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;})).toBeTruthy();
  await page.keyboard.press("Escape");
  await details.getByRole("button",{name:"View all contact details"}).click();
  await details.getByRole("button",{name:"Billing address",exact:true}).click();
  const billing=details.locator(".cw-property-group").filter({has:page.getByRole("button",{name:"Billing address",exact:true})});
  await expect(billing.locator("dt")).toHaveText(["Street","City","State / province","Postal code","Country","Phone"]);
  await page.getByRole("button",{name:"Minimal contact",exact:true}).click();
  await expect(page.getByRole("heading",{name:/Neel Shah/})).toBeVisible();
  await switcher.getByRole("button",{name:"Opportunities"}).click();
  await expect(page).toHaveURL(/scenario=preview-contact-sparse/);
  await expect(page).toHaveURL(/contact_view=opportunities/);
  await page.reload();
  await expect(page.getByRole("heading",{name:/Neel Shah/})).toBeVisible();
  await expect(page.getByRole("heading",{name:"No linked opportunities"})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test("business development workflow logs a call with linked follow-up, notes and communication",async({page})=>{
  await page.goto(url);
  const history=page.getByRole("region",{name:"Activity history"});
  await openActivity(page,"Log a call");
  const dialog=page.getByRole("dialog",{name:"Log a call"});
  await dialog.getByLabel("Subject / outcome").fill("Discussed annual contract");
  await dialog.getByLabel("Call notes").fill("Client wants a revised quotation");
  await dialog.getByLabel("Call outcome").selectOption("CONNECTED");
  await dialog.getByRole("checkbox",{name:"Schedule a follow-up"}).check();
  await dialog.getByLabel("Follow-up subject").fill("Send revised quotation");
  await dialog.getByLabel("Follow-up date").fill("2026-11-25");
  await dialog.getByLabel("Assignee",{exact:true}).selectOption("preview-user-2");
  await dialog.getByRole("button",{name:"Save call and follow-up"}).click();
  await expect(dialog).toHaveCount(0);
  await expect(history.getByText("Call and follow-up saved.")).toBeVisible();
  await expect(history.locator(".cw-upcoming").getByRole("heading",{name:"Send revised quotation"})).toBeVisible();
  await expect(history.getByRole("heading",{name:"Discussed annual contract"})).toBeVisible();
  await openActivity(page,"Add note");
  await page.getByRole("dialog").getByLabel("Subject").fill("Buying preference");
  await page.getByRole("dialog").getByLabel("Note",{exact:true}).fill("Annual budget approval by finance");
  await page.getByRole("dialog").getByRole("button",{name:"Save activity"}).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await history.getByRole("button",{name:"Notes",exact:true}).click();
  await expect(history.getByRole("heading",{name:"Buying preference"})).toBeVisible();
  await openActivity(page,"Log email");
  await page.getByRole("dialog").getByLabel("Subject").fill("Quotation email sent externally");
  await page.getByRole("dialog").getByLabel("Interaction notes").fill("Sent via existing mail client");
  await page.getByRole("dialog").getByRole("button",{name:"Save activity"}).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await history.getByRole("button",{name:"Communications",exact:true}).click();
  await expect(history.getByRole("heading",{name:"Quotation email sent externally"})).toBeVisible();
});

test("commercial workspace saves relationship and scoped opportunity details",async({page})=>{
  await page.goto(url);
  await page.getByRole("button",{name:"Edit relationship"}).click();
  const relationship=page.getByRole("dialog",{name:"Edit relationship"});
  await relationship.getByLabel("Relationship stage").selectOption("QUALIFIED");
  await relationship.getByRole("button",{name:"Save relationship"}).click();
  await expect(relationship).toHaveCount(0);
  await expect(page.locator(".cw-properties").getByText("Qualified",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Opportunities",exact:true}).click();
  await page.getByRole("button",{name:"Add opportunity"}).click();
  const dialog=page.getByRole("dialog",{name:"Add opportunity"});
  await dialog.getByLabel("Opportunity name").fill("Renewal proposal");
  await dialog.getByLabel("Expected close date").fill("2026-12-30");
  await dialog.getByLabel("Stage",{exact:true}).selectOption("FOLLOW_UP");
  await dialog.getByLabel("Deal value").fill("50000.00");
  await dialog.getByLabel("Currency code").fill("INR");
  await dialog.getByLabel("Next step").fill("Review commercial offer");
  await dialog.getByRole("button",{name:"Create opportunity"}).click();
  await expect(dialog).toHaveCount(0);
  const row=page.locator(".cw-opportunities li").filter({has:page.getByRole("link",{name:"Renewal proposal"})});
  await expect(row).toContainText("INR 50000.00");
  await expect(row).toContainText("Review commercial offer");
  await row.getByRole("button",{name:"Edit",exact:true}).click();
  const editor=page.getByRole("dialog",{name:"Edit opportunity"});
  await editor.getByLabel("Next step").fill("Finalize proposal");
  await editor.getByRole("button",{name:"Save changes"}).click();
  await expect(editor).toHaveCount(0);
  await expect(row).toContainText("Finalize proposal");
});

test("due filters and current-page contact navigation support daily prospect work",async({page})=>{
  await page.clock.setFixedTime(new Date("2026-11-28T12:00:00Z"));
  await page.goto(url);
  const history=page.getByRole("region",{name:"Activity history"});
  await expect(history.locator(".cw-upcoming .cw-deadline[data-deadline=overdue]")).toHaveCount(1);
  await history.getByRole("button",{name:"Filter",exact:true}).click();
  await history.locator(".cw-filter-option").filter({hasText:"Overdue"}).click();
  await expect(history.locator(".cw-timeline-item")).toHaveCount(1);
  await expect(history.getByRole("heading",{name:"Prepare technical proposal"})).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"Next contact",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Neel Shah"})).toBeVisible();
  await page.getByRole("button",{name:"Previous contact",exact:true}).click();
  await expect(page.getByRole("heading",{name:/Priya Anjali Kapoor/})).toBeVisible();
});

test("DNC opt-in and audited manual activity corrections preserve workspace behavior",async({page})=>{
  await page.goto(url);
  const history=page.getByRole("region",{name:"Activity history"});
  await openActivity(page,"Log a call");
  const dialog=page.getByRole("dialog",{name:"Log a call"});
  await dialog.getByLabel("Subject / outcome").fill("Call preference");
  await dialog.getByLabel("Call notes").fill("Requested no more calls");
  await dialog.getByLabel("Call outcome").selectOption("DNC");
  await dialog.getByRole("checkbox",{name:"Mark contact as do not call"}).check();
  await dialog.getByRole("button",{name:"Save call",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(/Do not call — check/)).toBeVisible();
  await openActivity(page,"Add note");
  await page.getByRole("dialog").getByLabel("Subject").fill("Correction example");
  await page.getByRole("dialog").getByLabel("Note",{exact:true}).fill("Original note");
  await page.getByRole("dialog").getByRole("button",{name:"Save activity"}).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await history.getByRole("button",{name:"Expand details: Correction example"}).click();
  await history.getByRole("button",{name:"Edit activity",exact:true}).click();
  const correction=page.getByRole("dialog",{name:"Edit activity",exact:true});
  await expect(correction).toBeVisible();
  await correction.getByRole("textbox",{name:"Note",exact:true}).fill("Corrected note");
  await correction.getByRole("button",{name:"Save changes"}).click();
  await expect(correction).toHaveCount(0);
  await expect(history.getByText("Corrected note",{exact:true})).toBeVisible();
  await history.getByRole("button",{name:"Delete activity",exact:true}).click();
  await page.getByRole("dialog").getByRole("button",{name:"Delete activity",exact:true}).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(history.getByRole("heading",{name:"Correction example"})).toHaveCount(0);
});
test("router navigation protects retained drafts from prospect and module navigation",async({page})=>{
  await page.goto(url);
  await openActivity(page,"Log a call");
  await page.getByLabel("Subject / outcome").fill("Retained draft");
  await cancelActivity(page);
  page.once("dialog",dialog=>dialog.dismiss());
  await page.getByRole("button",{name:"Minimal contact",exact:true}).click();
  await expect(page.getByRole("heading",{name:/Priya Anjali Kapoor/})).toBeVisible();
  await openActivity(page,"Log a call");
  await expect(page.getByLabel("Subject / outcome")).toHaveValue("Retained draft");
  await cancelActivity(page);
  page.once("dialog",dialog=>dialog.accept());
  await page.getByRole("button",{name:"Minimal contact",exact:true}).click();
  await expect(page.getByRole("heading",{name:/Neel Shah/})).toBeVisible();
});

test("CRM email template preview and simulated send retain drafts on failure",async({page})=>{
  await page.goto(url);
  await page.getByRole("button",{name:"Fail next write",exact:true}).click();
  await openActivity(page,"Compose email");
  const dialog=page.getByRole("dialog",{name:"Compose email"});
  await dialog.getByRole("combobox",{name:"Email template",exact:true}).selectOption("preview-template");
  await expect(dialog.getByLabel("Subject",{exact:true})).toHaveValue("Hello Priya");
  await expect(dialog.getByLabel("Message",{exact:true})).toHaveValue("Thank you, Priya.");
  await dialog.getByRole("button",{name:"Send email",exact:true}).click();
  await expect(dialog.getByRole("alert")).toContainText("Simulated preview failure");
  await expect(dialog.getByRole("combobox",{name:"Email template",exact:true})).toHaveValue("preview-template");
  await expect(dialog.getByLabel("Subject",{exact:true})).toHaveValue("Hello Priya");
  await expect(dialog.getByLabel("Message",{exact:true})).toHaveValue("Thank you, Priya.");
  await dialog.getByRole("button",{name:"Send email",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Email sent.",{exact:true})).toBeVisible();
});


test("populated contacts listing runs without login and paginates, searches and opens real detail workspace",async({page})=>{
  const apiRequests=[];
  page.on("request",request=>{if(new URL(request.url()).pathname.startsWith("/api/"))apiRequests.push(request.url());});
  await page.goto("/dev/contacts-preview");
  await expect(page.getByRole("heading",{name:"Contacts",exact:true})).toBeVisible();
  await expect(page.getByText("Showing 1–20 of 28 contacts",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Next page",exact:true}).click();
  await expect(page.getByText("Showing 21–28 of 28 contacts",{exact:true})).toBeVisible();
  await page.getByRole("searchbox",{name:"Search contacts"}).fill("Aisha");
  await expect(page.getByText("Showing 1–1 of 1 contacts",{exact:true})).toBeVisible();
  await page.getByRole("link",{name:"Aisha Verma",exact:true}).click();
  await expect(page.getByRole("heading",{name:/Aisha Verma/})).toBeVisible();
  await page.getByRole("button",{name:"Back to contacts",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Contacts",exact:true})).toBeVisible();
  expect(apiRequests).toEqual([]);
});


test("contact listing selection stays compact with an accessible hit target and contextual controls", async ({page}) => {
  for (const width of [1440, 768, 360]) {
    await page.setViewportSize({width,height:900});
    await page.goto("/dev/contacts-preview?clean=1");
    await expect(page.getByText("Showing 1–20 of 28 contacts",{exact:true})).toBeVisible();
    const all = page.getByRole("checkbox",{name:"Select all contacts on this page",exact:true});
    const first = page.locator(".cl-table tbody").getByRole("checkbox").first();
    for (const checkbox of [all,first]) {
      await expect(checkbox).toHaveCSS("width","16px");
      await expect(checkbox).toHaveCSS("height","16px");
      await expect(checkbox).toHaveCSS("padding","0px");
      await expect(checkbox.locator("..")).toHaveCSS("height","44px");
    }
    await expect(page.locator(".cl-toolbar").getByText("Select page",{exact:true})).toHaveCount(0);
    await expect(page.locator(".cl-check-heading").getByRole("checkbox")).toBeVisible();
    await expect(page.locator(".cl-toolbar").getByText("All contacts",{exact:true})).toHaveCount(0);
    await expect(page.getByRole("button",{name:"Delete selected",exact:true})).toHaveCount(0);
    await first.focus();
    await page.keyboard.press("Space");
    await expect(first).toBeChecked();
    await expect(all).toHaveJSProperty("indeterminate",true);
    await expect(page.getByText("1 selected",{exact:true})).toBeVisible();
    await all.check();
    await expect(page.getByText("20 selected",{exact:true})).toBeVisible();
    await page.getByRole("button",{name:"Clear",exact:true}).click();
    await expect(first).not.toBeChecked();
    await expect(page.getByRole("button",{name:"Delete selected",exact:true})).toHaveCount(0);
    await expect(page.getByRole("searchbox",{name:"Search contacts"})).toHaveCSS("border-top-width","0px");
  }
});


test("contact checkbox morphs into a circle and reveals the tick without delaying selection", async ({page}) => {
  await page.goto("/dev/contacts-preview?clean=1");
  await expect(page.getByText("Showing 1–20 of 28 contacts",{exact:true})).toBeVisible();
  const first=page.locator(".cl-table tbody").getByRole("checkbox").first();
  const all=page.getByRole("checkbox",{name:"Select all contacts on this page",exact:true});
  const glyph=(locator,pseudo)=>locator.evaluate((element,part)=>getComputedStyle(element,part).opacity,pseudo);
  await expect(first).toHaveCSS("border-radius","4px");
  await first.check();
  await expect(first).toBeChecked();
  await expect(page.getByText("1 selected",{exact:true})).toBeVisible();
  await expect(first).toHaveCSS("border-radius","50%");
  await expect.poll(()=>glyph(first,"::after")).toBe("1");
  await expect(all).toHaveJSProperty("indeterminate",true);
  await expect.poll(()=>glyph(all,"::before")).toBe("1");
  await expect.poll(()=>glyph(all,"::after")).toBe("0");
  await first.focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Space");
  await page.keyboard.press("Space");
  await expect(first).not.toBeChecked();
  await expect(first).toHaveCSS("border-radius","4px");
  await expect.poll(()=>glyph(first,"::after")).toBe("0");
  await page.emulateMedia({reducedMotion:"reduce"});
  await first.check();
  await expect(first).toHaveCSS("transition-duration","0s");
  await expect(first).toHaveCSS("border-radius","50%");
  expect(await first.evaluate(element=>getComputedStyle(element,"::after").transitionDuration)).toBe("0s");
  expect(await glyph(first,"::after")).toBe("1");
});


test("saved relationship stage is refreshed in the contacts list", async ({page}) => {
  await page.goto("/dev/contacts-preview");
  const row=page.locator(".cl-table tbody tr").filter({has:page.getByRole("link",{name:"Aisha Verma",exact:true})});
  await expect(row.locator(".cl-stage")).toHaveText("New");
  await row.getByRole("link",{name:"Aisha Verma",exact:true}).click();
  await page.getByRole("button",{name:"Edit relationship",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"Edit relationship"});
  await dialog.getByLabel("Relationship stage").selectOption("QUALIFIED");
  await dialog.getByRole("button",{name:"Save relationship",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button",{name:"Back to contacts",exact:true}).click();
  await expect(row.locator(".cl-stage")).toHaveText("Qualified");
});


test("follow-up view uses recorded outreach and scheduled open tasks",async({page})=>{
  await page.goto("/dev/contacts-preview?clean=1");
  await expect(page.getByText("Showing 1–20 of 28 contacts",{exact:true})).toBeVisible();
  await expect(page.getByRole("columnheader",{name:"Outreach",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Follow-up due",exact:true}).click();
  await expect(page.getByRole("button",{name:"Follow-up due",exact:true})).toHaveAttribute("aria-pressed","true");
  await expect(page.locator(".cl-table tbody .cl-name").first()).toBeVisible();
  await expect(page.locator(".cl-table tbody tr:not(.cl-state-row)").filter({hasNot:page.locator(".cl-outreach-value[data-due=true]")})).toHaveCount(0);
  await page.getByRole("button",{name:"Follow-up due",exact:true}).click();
  await expect(page.getByText("Showing 1–20 of 28 contacts",{exact:true})).toBeVisible();
});

test("local file picker and drop target preserve attachments after a failed simulated send",async({page})=>{
  await page.goto(url);
  await expect(page.getByRole("heading",{name:/Priya Anjali Kapoor/})).toBeVisible();
  await page.getByRole("button",{name:"Fail next write",exact:true}).click();
  await openActivity(page,"Compose email");
  const dialog=page.getByRole("dialog",{name:"Compose email"});
  await dialog.getByLabel("Subject",{exact:true}).fill("Proposal");
  await dialog.getByLabel("Message",{exact:true}).fill("Synthetic attachment test.");
  await dialog.locator('input[type="file"]').setInputFiles({name:"proposal.txt",mimeType:"text/plain",buffer:Buffer.from("sample")});
  await expect(dialog.getByText("proposal.txt",{exact:true})).toBeVisible();
  const dataTransfer=await page.evaluateHandle(()=>{const data=new DataTransfer();data.items.add(new File(["synthetic"],"notes.txt",{type:"text/plain"}));return data;});
  await dialog.getByRole("button",{name:/Choose files/}).dispatchEvent("drop",{dataTransfer});
  await dataTransfer.dispose();
  await expect(dialog.getByText("notes.txt",{exact:true})).toBeVisible();
  await dialog.getByRole("button",{name:"Remove notes.txt",exact:true}).click();
  await expect(dialog.getByText("notes.txt",{exact:true})).toHaveCount(0);
  await dialog.getByRole("button",{name:"Send email",exact:true}).click();
  await expect(dialog.getByRole("alert")).toContainText("Simulated preview failure");
  await expect(dialog.getByText("proposal.txt",{exact:true})).toBeVisible();
  await dialog.getByRole("button",{name:"Send email",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await openActivity(page,"Compose email");
  await expect(dialog.getByText("proposal.txt",{exact:true})).toHaveCount(0);
});

test("preview demonstrates canonical contact links and legacy compatibility without login",async({page})=>{
  await page.goto(url+"?legacy=1");
  await expect(page.getByRole("heading",{name:/Priya Anjali Kapoor/})).toBeVisible();
  await expect(page.getByTestId("preview-app-route")).toHaveText("/v2/contacts/CON-000021");
  await expect(page).toHaveURL(/contact_code=CON-000021/);
  await page.getByRole("button",{name:"Reference layout",exact:true}).click();
  await expect(page.getByTestId("preview-app-route")).toHaveText("/v2/contacts/CON-000003");
  await page.reload();
  await expect(page.getByRole("heading",{name:/Rakesh Sharma/})).toBeVisible();
  await page.getByRole("button",{name:"Contact list",exact:true}).click();
  await expect(page.getByTestId("preview-app-route")).toHaveText("/v2/contacts");
  await expect(page).toHaveURL(/view=list/);
  await page.reload();
  await expect(page.getByTestId("preview-app-route")).toHaveText("/v2/contacts");
});

test("attachment motion follows drag and removal state, with reduced-motion support",async({page})=>{
  await page.goto(url);
  await openActivity(page,"Compose email");
  const dialog=page.getByRole("dialog",{name:"Compose email"});
  const drop=dialog.locator(".cw-attachment-drop");
  const transfer=await page.evaluateHandle(()=>{const d=new DataTransfer();d.items.add(new File(["synthetic"],"motion.txt",{type:"text/plain"}));return d;});
  await drop.dispatchEvent("dragenter",{dataTransfer:transfer});
  await expect(drop).toHaveAttribute("data-dragging","true");
  await expect(drop).toContainText("Drop files to attach");
  await drop.dispatchEvent("dragleave",{dataTransfer:transfer});
  await expect(drop).toHaveAttribute("data-dragging","false");
  await drop.dispatchEvent("dragenter",{dataTransfer:transfer});
  await drop.dispatchEvent("drop",{dataTransfer:transfer});
  await transfer.dispose();
  await expect(drop).toHaveAttribute("data-dragging","false");
  await expect(dialog.locator(".cw-attachment-count")).toContainText("1/5");
  await expect(dialog.locator(".cw-attachment-row[data-new=true]")).toHaveCount(1);
  const remove=dialog.getByRole("button",{name:"Remove motion.txt",exact:true});
  await remove.focus();
  await page.keyboard.press("Enter");
  await expect(dialog.locator(".cw-attachment-count")).toContainText("0/5");
  await expect(remove).toHaveCount(0);
  await expect(drop).toBeFocused();
  await expect(dialog.getByText("motion.txt",{exact:true})).toHaveCount(0);
  await page.emulateMedia({reducedMotion:"reduce"});
  await dialog.locator('input[type="file"]').setInputFiles({name:"static.txt",mimeType:"text/plain",buffer:Buffer.from("sample")});
  await expect(dialog.locator(".cw-attachment-row[data-new=true]")).toHaveCSS("animation-name","none");
  await expect(drop).toHaveCSS("transition-duration","0s");
  await dialog.getByRole("button",{name:"Remove static.txt",exact:true}).click();
  await expect(dialog.locator(".cw-attachment-exit")).toHaveCount(0);
});


test("populated listing uses canonical readable contact links",async({page})=>{
  await page.goto("/dev/contacts-preview");
  const link=page.getByRole("link",{name:"Aisha Verma",exact:true});
  await expect(link).toHaveAttribute("href","/v2/contacts/CON-000100");
  await link.click();
  await expect(page.getByTestId("preview-app-route")).toHaveText("/v2/contacts/CON-000100");
  await expect(page.getByRole("heading",{name:/Aisha Verma/})).toBeVisible();
});


test("page and selected CSV downloads have explicit scope; pagination clears selection",async({page})=>{
  await page.goto("/dev/contacts-preview?clean=1");
  await expect(page.getByText("Showing 1–20 of 28 contacts",{exact:true})).toBeVisible();
  let download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Export page",exact:true}).click();
  await page.getByRole("button",{name:"CSV (.csv)",exact:true}).click();
  let csv=await download;
  expect(csv.suggestedFilename()).toBe("contacts-page-1.csv");
  expect((await readFile(await csv.path(),"utf8")).split("\r\n")).toHaveLength(21);
  const row=page.locator(".cl-table tbody tr").filter({has:page.getByRole("link",{name:"Aisha Verma",exact:true})});
  await row.getByRole("checkbox").check();
  download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Export selected",exact:true}).click();
  await page.getByRole("button",{name:"CSV (.csv)",exact:true}).click();
  csv=await download;
  expect(csv.suggestedFilename()).toBe("contacts-selected.csv");
  const text=await readFile(await csv.path(),"utf8");
  expect(text.split("\r\n")).toHaveLength(2);
  expect(text).toContain('"Aisha","Verma"');
  await page.getByRole("button",{name:"Next page",exact:true}).click();
  await expect(page.getByText("Showing 21–28 of 28 contacts",{exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Export page",exact:true})).toBeEnabled();
  await expect(page.getByRole("button",{name:"Delete selected",exact:true})).toHaveCount(0);
});

test("bulk delete cancellation and partial failure retain only failed selected records",async({page})=>{
  await page.goto("/dev/contacts-preview");
  await expect(page.getByText("Showing 1–20 of 28 contacts",{exact:true})).toBeVisible();
  const a=page.locator(".cl-table tbody tr").filter({has:page.getByRole("link",{name:"Aisha Verma",exact:true})});
  const b=page.locator(".cl-table tbody tr").filter({has:page.getByRole("link",{name:"Kabir Sethi",exact:true})});
  await a.getByRole("checkbox").check();await b.getByRole("checkbox").check();
  const remove=page.getByRole("button",{name:"Delete selected",exact:true});
  page.once("dialog",dialog=>dialog.dismiss());
  await remove.click();
  await expect(page.getByText("2 selected",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Fail next write",exact:true}).click();
  page.once("dialog",dialog=>dialog.accept());
  await remove.click();
  await expect(page.getByText("Showing 1–20 of 27 contacts",{exact:true})).toBeVisible();
  await expect(a.getByRole("checkbox")).toBeChecked();
  await expect(b).toHaveCount(0);
  await expect(page.getByText("1 selected",{exact:true})).toBeVisible();
  await page.getByRole("searchbox",{name:"Search contacts"}).fill("Aisha");
  await expect(page.getByText("Showing 1–1 of 1 contacts",{exact:true})).toBeVisible();
  await expect(a.getByRole("checkbox")).not.toBeChecked();
});


test("contacts listing uses the native shell background with no extra container inset",async({page})=>{
  for(const width of [1440,768,360]){
    await page.setViewportSize({width,height:900});
    await page.goto("/dev/contacts-preview?clean=1");
    await expect(page.getByText("Showing 1–20 of 28 contacts",{exact:true})).toBeVisible();
    const root=page.locator(".cl-page"),panel=page.locator(".cl-panel");
    for(const locator of [root,panel]){
      await expect(locator).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
      await expect(locator).toHaveCSS("padding","0px");
    }
    await expect(panel).toHaveCSS("border-top-width","0px");
    await expect(panel).toHaveCSS("border-radius","0px");
    for(const selector of [".cl-discovery-bar",".cl-toolbar",".cl-footer"]){
      await expect(page.locator(selector)).toHaveCSS("padding-left","0px");
      await expect(page.locator(selector)).toHaveCSS("padding-right","0px");
    }
    if(width>900)await expect(page.locator(".cl-table th").first()).toHaveCSS("background-color","rgb(241, 242, 242)");
    await expect(page.getByRole("button",{name:"Filter",exact:true})).toBeVisible();
    await page.getByRole("button",{name:"Filter",exact:true}).click();
    await expect(page.locator(".cl-filter-panel")).toHaveCSS("padding-left","0px");
    await expect(page.getByRole("combobox",{name:"Filter by relationship",exact:true})).toBeVisible();
  }
});


test("flat discovery toolbar groups independent views, filters and aligned selection",async({page})=>{
  await page.goto("/dev/contacts-preview?clean=1");
  await expect(page.getByText("Showing 1–20 of 28 contacts",{exact:true})).toBeVisible();
  const all=page.getByRole("checkbox",{name:"Select all contacts on this page",exact:true});
  const first=page.locator(".cl-table tbody").getByRole("checkbox").first();
  expect(Math.abs((await all.boundingBox()).x-(await first.boundingBox()).x)).toBeLessThan(2);
  await expect(page.locator(".cl-toolbar").getByRole("searchbox",{name:"Search contacts"})).toBeVisible();
  await expect(page.locator(".cl-toolbar").getByRole("combobox",{name:"Sort contacts"})).toBeVisible();
  await page.getByRole("button",{name:"My contacts",exact:true}).click();
  await page.getByRole("button",{name:"Follow-up due",exact:true}).click();
  await expect(page.getByRole("button",{name:"My contacts",exact:true})).toHaveAttribute("aria-pressed","true");
  await expect(page.getByRole("button",{name:"Follow-up due",exact:true})).toHaveAttribute("aria-pressed","true");
  const filter=page.getByRole("button",{name:"Filter",exact:true});
  await filter.click();
  const stage=page.getByRole("combobox",{name:"Filter by relationship"});
  await stage.selectOption("QUALIFIED");
  await page.getByRole("button",{name:"Remove Relationship filter"}).click();
  await expect(page.getByRole("button",{name:"Remove Relationship filter"})).toHaveCount(0);
  await stage.focus();await page.keyboard.press("Escape");
  await expect(filter).toBeFocused();await expect(filter).toHaveAttribute("aria-expanded","false");
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(page.locator(".cl-filter-reveal")).toHaveCSS("transition-duration","0s");
});

test("listing exposes full truncated values and outreach timestamps on keyboard focus",async({page})=>{
  await page.goto("/dev/contact-preview?view=list&clean=1");
  await expect(page.getByText("Showing 1–4 of 4 contacts",{exact:true})).toBeVisible();
  const row=page.locator(".cl-table tbody tr").filter({has:page.getByRole("link",{name:/Priya Anjali Kapoor/})});
  const name=row.getByRole("link",{name:/Priya Anjali Kapoor/});await name.focus();
  await expect(page.getByRole("tooltip")).toContainText("Priya Anjali Kapoor");await page.keyboard.press("Escape");
  const email=row.getByRole("button",{name:/Copy email for/});await email.focus();
  await expect(page.getByRole("tooltip")).toContainText("@");await page.keyboard.press("Escape");
  await row.locator(".cl-outreach").focus();await expect(page.getByRole("tooltip")).toContainText("Next:");
  await expect(row.locator(".cl-outreach-next")).toContainText(/overdue|due/i);
});


test("desktop contact columns prioritize identity and email and keep the header pinned to shell scrolling",async({page})=>{
  for(const width of [1440,1280,1100]){
    await page.setViewportSize({width,height:800});
    await page.goto("/dev/contacts-preview?clean=1");
    await expect(page.getByText("Showing 1–20 of 28 contacts",{exact:true})).toBeVisible();
    const column=async name=>(await page.getByRole("columnheader",{name,exact:true}).boundingBox()).width;
    expect(await column("Contact")).toBeGreaterThan((await column("Owner"))*1.6);
    expect(await column("Email")).toBeGreaterThan((await column("Call status"))*1.8);
    expect(await column("Outreach")).toBeGreaterThan(await column("Owner"));
    const code=page.locator(".cl-contact-code").first();
    await expect(code).toBeVisible();
    expect(await code.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
    const header=page.locator(".cl-table thead");
    const main=page.locator("main");
    const initial=(await header.boundingBox()).y;
    const scroll=await main.evaluate(el=>{el.scrollTop=700;return el.scrollTop;});
    expect(scroll).toBeGreaterThan(0);
    await expect.poll(async()=>Math.abs((await header.boundingBox()).y-(await main.boundingBox()).y)).toBeLessThan(3);
    expect((await header.boundingBox()).y).toBeLessThan(initial);
    await expect(header.locator("th").first()).toHaveCSS("background-color","rgb(241, 242, 242)");
  }
});


test("Excel download keeps page and selected scopes and export menu supports keyboard dismissal",async({page})=>{
  await page.goto("/dev/contacts-preview?clean=1");
  await expect(page.getByText("Showing 1–20 of 28 contacts",{exact:true})).toBeVisible();
  const trigger=page.getByRole("button",{name:"Export page",exact:true});
  await trigger.focus();await page.keyboard.press("Enter");
  await expect(page.getByRole("button",{name:"Excel (.xlsx)",exact:true})).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();await expect(trigger).toHaveAttribute("aria-expanded","false");
  await trigger.click();
  let download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Excel (.xlsx)",exact:true}).click();
  let workbook=await download;
  expect(workbook.suggestedFilename()).toBe("contacts-page-1.xlsx");
  let bytes=await readFile(await workbook.path());
  expect(bytes.readUInt32LE(0)).toBe(0x04034b50);
  expect(bytes.toString("utf8")).toContain('autoFilter ref="A4:F24"');
  const row=page.locator(".cl-table tbody tr").filter({has:page.getByRole("link",{name:"Aisha Verma",exact:true})});
  await row.getByRole("checkbox").check();
  await page.getByRole("button",{name:"Export selected",exact:true}).click();
  download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Excel (.xlsx)",exact:true}).click();
  workbook=await download;
  expect(workbook.suggestedFilename()).toBe("contacts-selected.xlsx");
  bytes=await readFile(await workbook.path());
  const text=bytes.toString("utf8");
  expect(text).toContain('autoFilter ref="A4:F5"');
  expect(text).toContain("Selected contacts | 1 contact");
  expect(text).toContain("Aisha");
  expect(text).not.toContain("Kabir");
});

test("recipient preview switches safely and preserves template, draft and local attachments",async({page})=>{
  await page.goto(url);
  await openActivity(page,"Compose email");
  const dialog=page.getByRole("dialog",{name:"Compose email"});
  await dialog.getByLabel("Subject",{exact:true}).fill("Draft subject");
  await dialog.getByLabel("Message",{exact:true}).fill("<b>Literal draft</b>");
  await dialog.locator('input[type="file"]').setInputFiles({name:"proposal.txt",mimeType:"text/plain",buffer:Buffer.from("sample")});
  await dialog.getByRole("button",{name:"Preview",exact:true}).click();
  await expect(dialog.getByRole("heading",{name:"Draft subject"})).toBeVisible();
  await expect(dialog.getByText("<b>Literal draft</b>",{exact:true})).toBeVisible();
  await expect(dialog.getByText("proposal.txt",{exact:true})).toBeVisible();
  await dialog.getByRole("button",{name:"Compose",exact:true}).click();
  await expect(dialog.getByLabel("Message",{exact:true})).toHaveValue("<b>Literal draft</b>");
  await dialog.getByRole("combobox",{name:"Email template",exact:true}).selectOption("preview-template");
  await dialog.getByRole("button",{name:"Preview",exact:true}).click();
  const frame=dialog.frameLocator('iframe[title="Rendered email message"]');
  await expect(frame.getByText("Thank you, Priya.")).toBeVisible();
  const iframe=dialog.locator("iframe");
  await expect(iframe).toHaveAttribute("sandbox","");
  const initialDocument=await iframe.getAttribute("srcdoc");
  expect(initialDocument).toContain("Thank you, Priya.");
  await dialog.getByRole("button",{name:"Mobile",exact:true}).click();
  await expect(dialog.getByRole("button",{name:"Mobile",exact:true})).toHaveAttribute("aria-pressed","true");
  await expect(iframe).toHaveAttribute("srcdoc",initialDocument);
  await expect(frame.getByText("Thank you, Priya.")).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await expect(dialog.getByRole("button",{name:"Send email",exact:true})).toBeVisible();
  await dialog.getByRole("button",{name:"Compose",exact:true}).click();
  await dialog.getByRole("combobox",{name:"Email template",exact:true}).selectOption("");
  await expect(dialog.getByLabel("Subject",{exact:true})).toHaveValue("Draft subject");
  await expect(dialog.getByText("proposal.txt",{exact:true})).toBeVisible();
  await cancelActivity(page);
});

test("HTML preview contains active content and remote images, while the local logo remains visible",async({page})=>{
  const external=[];
  await page.route("https://tracking.example.test/**",route=>{external.push(route.request().url());return route.abort();});
  await page.goto(url);
  await openActivity(page,"Compose email");
  const dialog=page.getByRole("dialog",{name:"Compose email"});
  await dialog.getByRole("button",{name:"Preview",exact:true}).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await expect(dialog.getByRole("button",{name:"Send email",exact:true})).toBeDisabled();
  await dialog.getByRole("button",{name:"Compose",exact:true}).click();
  await dialog.getByRole("combobox",{name:"Email template",exact:true}).selectOption("preview-security-template");
  await dialog.getByRole("button",{name:"Preview",exact:true}).click();
  const frame=dialog.frameLocator('iframe[title="Rendered email message"]');
  await expect(frame.getByText("Isolated template")).toBeVisible();
  await expect(frame.locator("script, meta[http-equiv=refresh]")).toHaveCount(0);
  await expect(frame.locator("a[href]")).toHaveCount(0);
  await expect(frame.getByAltText("External image")).not.toHaveAttribute("src",/https:/);
  await expect(frame.getByAltText("VSPH logo")).toHaveAttribute("src",/^data:image\/png;base64,/);
  await expect(frame.locator("body")).toHaveCSS("background-color","rgb(241, 245, 249)");
  await expect(frame.getByText("Disabled link")).toHaveCSS("text-decoration-line","underline");
  await frame.getByText("Disabled link").click();
  expect(external).toEqual([]);
  await cancelActivity(page);
});

test("email preview handles rapid keyboard switches, actual viewport width and reduced motion",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(url);
  await expect(page.getByRole("heading",{name:/Priya Anjali Kapoor/})).toBeVisible();
  await page.getByLabel("Slow requests").check();
  await openActivity(page,"Compose email");
  const dialog=page.getByRole("dialog",{name:"Compose email"});
  const compose=dialog.getByRole("button",{name:"Compose",exact:true});
  const preview=dialog.getByRole("button",{name:"Preview",exact:true});
  await dialog.getByLabel("Subject",{exact:true}).fill("Old draft");
  await dialog.getByLabel("Message",{exact:true}).fill("Original text");
  await preview.focus();
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("status")).toContainText("Preparing email preview");
  await expect(dialog.getByRole("button",{name:"Send email",exact:true})).toBeDisabled();
  await compose.focus();
  await page.keyboard.press("Enter");
  await expect(compose).toBeFocused();
  await dialog.getByLabel("Subject",{exact:true}).fill("New draft");
  await preview.focus();
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("heading",{name:"New draft"})).toBeVisible();
  await expect(dialog.getByRole("heading",{name:"Old draft"})).toHaveCount(0);
  await expect(preview).toBeFocused();
  const envelope=dialog.locator(".cw-email-envelope");
  const desktop=(await envelope.boundingBox()).width;
  expect(desktop).toBeGreaterThan(500);
  const mobile=dialog.getByRole("button",{name:"Mobile",exact:true});
  await mobile.focus();
  await page.keyboard.press("Enter");
  await expect(mobile).toBeFocused();
  await expect(envelope).toHaveCSS("max-width","375px");
  expect((await envelope.boundingBox()).width).toBeLessThanOrEqual(375);
  await expect(envelope).toHaveCSS("transition-duration","0s");
  await expect(dialog.locator(".cw-email-preview")).toHaveCSS("animation-name","none");
  await page.setViewportSize({width:390,height:844});
  const bounds=await dialog.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x+bounds.width).toBeLessThanOrEqual(390);
  await expect(dialog.getByRole("button",{name:"Send email",exact:true})).toBeVisible();
  await compose.focus();
  await page.keyboard.press("Enter");
  await expect(dialog.getByLabel("Subject",{exact:true})).toHaveValue("New draft");
  await cancelActivity(page);
});

test("email preview fills the viewport while compose stays compact and mobile stays phone-width",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(url);
  await openActivity(page,"Compose email");
  const dialog=page.getByRole("dialog",{name:"Compose email"});
  const compose=dialog.getByRole("button",{name:"Compose",exact:true});
  const preview=dialog.getByRole("button",{name:"Preview",exact:true});
  const send=dialog.getByRole("button",{name:"Send email",exact:true});
  const template=dialog.getByRole("combobox",{name:"Email template",exact:true});
  const initial=await dialog.boundingBox();
  expect(initial.width).toBeLessThan(700);
  await template.selectOption("preview-template");
  await preview.click();
  const frame=dialog.locator("iframe");
  await expect(dialog.frameLocator("iframe").getByText("Thank you, Priya.")).toBeVisible();
  expect(await dialog.boundingBox()).toEqual({x:0,y:0,width:1280,height:900});
  const desktop=await frame.boundingBox();
  expect(desktop.width).toBeGreaterThan(1100);
  expect(desktop.height).toBeGreaterThan(400);
  const documentBefore=await frame.getAttribute("srcdoc");
  await dialog.getByRole("button",{name:"Mobile",exact:true}).click();
  await expect(dialog.locator(".cw-email-envelope")).toHaveCSS("max-width","375px");
  expect((await dialog.locator(".cw-email-envelope").boundingBox()).width).toBeLessThanOrEqual(375);
  await expect(frame).toHaveAttribute("srcdoc",documentBefore);
  await expect(frame).toHaveAttribute("sandbox","");
  for(const viewport of [{width:390,height:844},{width:360,height:640},{width:844,height:390}]){
    await page.setViewportSize(viewport);
    expect(await dialog.boundingBox()).toEqual({x:0,y:0,...viewport});
    const button=await send.boundingBox();
    expect(button.y).toBeGreaterThanOrEqual(0);
    expect(button.y+button.height).toBeLessThanOrEqual(viewport.height);
    expect(button.x+button.width).toBeLessThanOrEqual(viewport.width);
    expect(await dialog.locator(".cw-edit-scroll").evaluate(node=>node.scrollWidth<=node.clientWidth)).toBe(true);
  }
  await page.setViewportSize({width:1280,height:900});
  await compose.click();
  await expect(compose).toBeFocused();
  await expect(template).toHaveValue("preview-template");
  expect((await dialog.boundingBox()).width).toBe(initial.width);
  await cancelActivity(page);
});

test("fullscreen preview keeps its bounds and keyboard focus through loading, failure and retry",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(url+"?emailPreviewFailure=1");
  await page.getByLabel("Slow requests").check();
  await openActivity(page,"Compose email");
  const dialog=page.getByRole("dialog",{name:"Compose email"});
  const preview=dialog.getByRole("button",{name:"Preview",exact:true});
  const send=dialog.getByRole("button",{name:"Send email",exact:true});
  await dialog.getByLabel("Subject",{exact:true}).fill("Retry draft");
  await dialog.getByLabel("Message",{exact:true}).fill("Preserved message");
  await preview.click();
  await expect(dialog.getByRole("status")).toContainText("Preparing email preview");
  expect(await dialog.boundingBox()).toEqual({x:0,y:0,width:1280,height:900});
  await expect(send).toBeDisabled();
  await expect(dialog.getByRole("alert")).toContainText("Simulated temporary email preview failure");
  expect(await dialog.boundingBox()).toEqual({x:0,y:0,width:1280,height:900});
  await expect(send).toBeDisabled();
  const retry=dialog.getByRole("button",{name:"Retry preview",exact:true});
  await retry.focus();
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("status")).toContainText("Preparing email preview");
  await expect(preview).toBeFocused();
  expect(await dialog.boundingBox()).toEqual({x:0,y:0,width:1280,height:900});
  await expect(dialog.getByRole("heading",{name:"Retry draft"})).toBeVisible();
  await expect(dialog.getByText("Preserved message",{exact:true})).toBeVisible();
  await expect(preview).toBeFocused();
  await expect(send).toBeEnabled();
  expect(await dialog.boundingBox()).toEqual({x:0,y:0,width:1280,height:900});
  await dialog.getByRole("button",{name:"Compose",exact:true}).click();
  await expect(dialog.getByLabel("Message",{exact:true})).toHaveValue("Preserved message");
  await cancelActivity(page);
});

test("long template and five attachments preserve reading height, scroll reachability and footer",async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(url);
  await openActivity(page,"Compose email");
  const dialog=page.getByRole("dialog",{name:"Compose email"});
  await dialog.getByRole("combobox",{name:"Email template",exact:true}).selectOption("preview-long-template");
  const names=Array.from({length:5},(_,i)=>"quarterly-customer-review-".repeat(5)+i+".txt");
  await dialog.locator('input[type="file"]').setInputFiles(names.map(name=>({name,mimeType:"text/plain",buffer:Buffer.from("sample")})));
  await expect(dialog.locator(".cw-attachment-count")).toContainText("5/5");
  await dialog.getByRole("button",{name:"Preview",exact:true}).click();
  await expect(dialog.getByRole("heading",{name:/Quarterly customer review/})).toBeVisible();
  const frame=dialog.locator("iframe"), last=dialog.frameLocator("iframe").getByText("End of long template",{exact:true});
  const scroll=dialog.locator(".cw-edit-scroll");
  const rows=dialog.locator(".cw-email-preview-attachments li");
  await expect(rows).toHaveCount(5);
  const send=dialog.getByRole("button",{name:"Send email",exact:true});
  const mobile=dialog.getByRole("button",{name:"Mobile",exact:true});
  const documentBefore=await frame.getAttribute("srcdoc");
  for(const viewport of [{width:1280,height:900},{width:1366,height:768},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
    await page.setViewportSize(viewport);
    if(viewport.width<1000&&!await mobile.getAttribute("aria-pressed").then(v=>v==="true"))await mobile.click();
    expect(await dialog.boundingBox()).toEqual({x:0,y:0,...viewport});
    const bounds=await frame.boundingBox();
    expect(bounds.height).toBeGreaterThanOrEqual(Math.max(280,Math.min(viewport.height*.55,720))-1);
    expect(await scroll.evaluate(node=>node.scrollWidth<=node.clientWidth)).toBe(true);
    await frame.evaluate(node=>node.scrollIntoView({block:"start"}));
    await last.evaluate(node=>node.scrollIntoView({block:"end"}));
    expect(await last.evaluate(node=>node.getBoundingClientRect().bottom<=window.innerHeight+1)).toBe(true);
    await rows.last().evaluate(node=>node.scrollIntoView({block:"end"}));
    await expect(rows.last()).toBeInViewport();
    await expect(send).toBeInViewport();
    await expect(frame).toHaveAttribute("srcdoc",documentBefore);
    await expect(frame).toHaveAttribute("sandbox","");
  }
  await page.setViewportSize({width:1280,height:900});
  await dialog.getByRole("button",{name:"Compose",exact:true}).click();
  await expect(dialog.locator(".cw-attachment-count")).toContainText("5/5");
  await cancelActivity(page);
});

test("contact quick create expands without losing the draft and saves through the actual list", async ({page}) => {
  await page.goto("/dev/contacts-preview?clean=1");
  const trigger=page.getByRole("button",{name:"New contact",exact:true}).first();
  await trigger.click();
  const dialog=page.getByRole("dialog",{name:"New contact",exact:true});
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("First name *",{exact:true})).toBeVisible();
  await expect(dialog.getByLabel("Middle name",{exact:true})).toHaveCount(0);
  await dialog.getByRole("button",{name:"Create contact",exact:true}).click();
  await expect(dialog.getByText("Enter a first name.",{exact:true})).toBeVisible();
  await dialog.getByLabel("First name *",{exact:true}).fill("Quick");
  await dialog.getByLabel("Last name *",{exact:true}).fill("Preview");
  await dialog.getByLabel("Work email",{exact:true}).fill("quick@example.test");
  await dialog.getByRole("button",{name:"Additional details",exact:true}).click();
  await expect(dialog.getByLabel("First name *",{exact:true})).toHaveValue("Quick");
  await dialog.getByLabel("Middle name",{exact:true}).fill("Draft");
  await dialog.getByRole("button",{name:"Quick view",exact:true}).click();
  await expect(dialog.getByLabel("Work email",{exact:true})).toHaveValue("quick@example.test");
  await dialog.getByRole("button",{name:"Additional details",exact:true}).click();
  await expect(dialog.getByLabel("Middle name",{exact:true})).toHaveValue("Draft");
  await dialog.getByRole("button",{name:"Quick view",exact:true}).click();
  await dialog.getByRole("button",{name:"Create contact",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("link",{name:/Quick.*Preview/})).toBeVisible();
});

test("contact quick create protects a dirty draft and fits mobile", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.setViewportSize({width:360,height:800});
  await page.goto("/dev/contacts-preview?clean=1");
  await page.getByRole("button",{name:"New contact",exact:true}).first().click();
  const dialog=page.getByRole("dialog",{name:"New contact",exact:true});
  await dialog.getByLabel("First name *",{exact:true}).fill("Unsaved");
  const bounds=await dialog.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x+bounds.width).toBeLessThanOrEqual(360);
  page.once("dialog",prompt=>prompt.dismiss());
  await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(dialog.getByLabel("First name *",{exact:true})).toHaveValue("Unsaved");
  page.once("dialog",prompt=>prompt.accept());
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("contact create preserves account ID and focuses mode controls", async ({page}) => {
  await page.goto("/dev/contacts-preview?clean=1");
  const trigger=page.getByRole("button",{name:"New contact",exact:true}).first();
  await trigger.click();
  const dialog=page.getByRole("dialog",{name:"New contact",exact:true});
  await expect(dialog.getByLabel("First name *",{exact:true})).toBeFocused();
  const account=dialog.getByLabel("Linked account",{exact:true});
  await account.selectOption("preview-account-meridian");
  await dialog.getByLabel("Find account",{exact:true}).fill("No match");
  await expect(account).toHaveValue("preview-account-meridian");
  await dialog.getByRole("button",{name:"Additional details",exact:true}).click();
  await expect(dialog.getByRole("button",{name:"Quick view",exact:true})).toBeFocused();
  await expect(dialog.getByLabel("Linked account",{exact:true})).toHaveValue("preview-account-meridian");
  await dialog.getByRole("button",{name:"Create contact",exact:true}).click();
  await expect(dialog.getByText("Enter a first name.",{exact:true})).toBeVisible();
  await expect(dialog.getByLabel("First name *",{exact:true})).toBeFocused();
  await dialog.getByRole("button",{name:"Quick view",exact:true}).click();
  await expect(dialog.getByRole("button",{name:"Additional details",exact:true})).toBeFocused();
  await expect(account).toHaveValue("preview-account-meridian");
  page.once("dialog",prompt=>prompt.accept());
  await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("contact create retains a failed draft and retries exactly once", async ({page}) => {
  await page.goto("/dev/contacts-preview");
  await page.getByRole("button",{name:"Fail next write",exact:true}).click();
  await page.getByRole("checkbox",{name:"Slow requests"}).check();
  await page.getByRole("button",{name:"New contact",exact:true}).first().click();
  const dialog=page.getByRole("dialog",{name:"New contact",exact:true});
  await dialog.getByLabel("First name *",{exact:true}).fill("Retry");
  await dialog.getByLabel("Last name *",{exact:true}).fill("Creation");
  await dialog.getByRole("button",{name:"Create contact",exact:true}).click();
  await expect(dialog.getByRole("button",{name:"Saving...",exact:true})).toBeDisabled();
  await expect(dialog.getByRole("button",{name:"Close",exact:true})).toBeDisabled();
  await expect(dialog.getByRole("alert")).toContainText("Simulated preview failure");
  await expect(dialog.getByLabel("First name *",{exact:true})).toHaveValue("Retry");
  await expect(dialog.getByLabel("Last name *",{exact:true})).toHaveValue("Creation");
  await dialog.getByRole("button",{name:"Create contact",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("link",{name:/\bRetry Creation\b/})).toHaveCount(1);
});

test("view-only contact preview does not expose the create action", async ({page}) => {
  await page.goto("/dev/contacts-preview?clean=1&contactAccess=view");
  await expect(page.getByRole("heading",{name:"Contacts",exact:true})).toBeVisible();
  await expect(page.getByRole("link",{name:"Aisha Verma",exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"New contact",exact:true})).toHaveCount(0);
});

test("expanded contact sections jump to headings and live preview reflects the draft", async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/dev/contacts-preview?clean=1");
  await page.getByRole("button",{name:"New contact",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"New contact",exact:true});
  await dialog.getByLabel("First name *",{exact:true}).fill("Ada");
  await dialog.getByLabel("Last name *",{exact:true}).fill("Preview");
  await dialog.getByRole("button",{name:"Additional details",exact:true}).click();
  const nav=dialog.getByRole("navigation",{name:"Contact creation sections"});
  const preview=dialog.getByRole("complementary",{name:"Contact preview"});
  await expect(preview).toContainText("Ada Preview");
  await expect(preview).toContainText("2 of 2 required names entered");
  await nav.getByRole("button",{name:"Relationships",exact:true}).click();
  await expect(dialog.getByRole("heading",{name:"Relations",exact:true})).toBeFocused();
  await dialog.getByLabel("Linked account",{exact:true}).selectOption("preview-account-meridian");
  await expect(preview).toContainText("Meridian Hospitality Group");
  await nav.getByRole("button",{name:"Shipping address",exact:true}).click();
  await expect(dialog.getByRole("heading",{name:"Shipping Address",exact:true})).toBeFocused();
  await dialog.locator("#cw-edit-shipping_city").fill("Mumbai");
  await dialog.getByRole("button",{name:"Quick view",exact:true}).click();
  await dialog.getByRole("button",{name:"Additional details",exact:true}).click();
  await expect(dialog.locator("#cw-edit-shipping_city")).toHaveValue("Mumbai");
  for(const width of [768,360]){
    await page.setViewportSize({width,height:800});
    await expect(nav).toBeVisible();
    expect(await dialog.locator(".creation-body").evaluate(node=>node.scrollWidth<=node.clientWidth)).toBe(true);
    await expect(dialog.getByRole("button",{name:"Create contact",exact:true})).toBeInViewport();
  }
  page.once("dialog",prompt=>prompt.accept());
  await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(dialog).toHaveCount(0);
});

test("save and add another retains failed draft, resets only after success and creates separate contacts", async ({page}) => {
  await page.goto("/dev/contacts-preview");
  await page.getByRole("button",{name:"Fail next write",exact:true}).click();
  await page.getByRole("button",{name:"New contact",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"New contact",exact:true});
  await dialog.getByLabel("First name *",{exact:true}).fill("Repeat");
  await dialog.getByLabel("Last name *",{exact:true}).fill("One");
  await dialog.getByLabel("Work email",{exact:true}).fill("one@example.test");
  await dialog.getByLabel("Linked account",{exact:true}).selectOption("preview-account-meridian");
  const repeat=dialog.getByRole("button",{name:"Save and add another",exact:true});
  await repeat.click();
  await expect(dialog.getByRole("alert")).toContainText("Simulated preview failure");
  await expect(dialog.getByLabel("First name *",{exact:true})).toHaveValue("Repeat");
  await expect(dialog.getByLabel("Work email",{exact:true})).toHaveValue("one@example.test");
  await repeat.click();
  await expect(dialog.getByLabel("First name *",{exact:true})).toHaveValue("");
  await expect(dialog.getByLabel("Work email",{exact:true})).toHaveValue("");
  await expect(dialog.getByLabel("Linked account",{exact:true})).toHaveValue("");
  await expect(dialog.getByLabel("First name *",{exact:true})).toBeFocused();
  await dialog.getByLabel("First name *",{exact:true}).fill("Repeat");
  await dialog.getByLabel("Last name *",{exact:true}).fill("Two");
  await dialog.getByRole("button",{name:"Create contact",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("link",{name:/\bRepeat One\b/})).toHaveCount(1);
  await expect(page.getByRole("link",{name:/\bRepeat Two\b/})).toHaveCount(1);
});

test("account detail rapid entry retains original account context and refreshes both saved contacts", async ({page}) => {
  await page.goto("/dev/contacts-preview?clean=1&creationContext=account");
  await expect(page.getByRole("heading",{name:"Meridian Hospitality Group",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"New Contact",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"New contact",exact:true});
  await expect(dialog.getByLabel("Linked account",{exact:true})).toHaveValue("preview-account-meridian");
  await dialog.getByLabel("First name *",{exact:true}).fill("Context");
  await dialog.getByLabel("Last name *",{exact:true}).fill("One");
  await dialog.getByRole("button",{name:"Save and add another",exact:true}).click();
  await expect(dialog.getByLabel("First name *",{exact:true})).toHaveValue("");
  await expect(dialog.getByLabel("Linked account",{exact:true})).toHaveValue("preview-account-meridian");
  await dialog.getByLabel("First name *",{exact:true}).fill("Context");
  await dialog.getByLabel("Last name *",{exact:true}).fill("Two");
  await dialog.getByRole("button",{name:"Create contact",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button",{name:/^Contacts \(/}).click();
  const accountContacts=page.getByRole("region",{name:"Account contacts",exact:true});
  for (const name of ["Context One","Context Two"]) {
    const row=accountContacts.getByText(name,{exact:true});
    await expect(row).toHaveCount(1);
    await expect(row).toBeVisible();
  }
});

test("account progressive panel creates and edits addresses without losing draft", async ({page})=>{
  await page.goto("/dev/contacts-preview?creationContext=accounts");
  await page.getByRole("button",{name:"Fail next write",exact:true}).click();
  await page.getByRole("button",{name:"New account",exact:true}).first().click();
  const dialog=page.getByRole("dialog",{name:"New account",exact:true});
  await expect(dialog.getByLabel("Account name *",{exact:true})).toBeFocused();
  await dialog.getByRole("button",{name:"Create account",exact:true}).click();
  await expect(dialog.getByText("Enter an account name.",{exact:true})).toBeVisible();
  await dialog.getByLabel("Account name *",{exact:true}).fill("Preview Company");
  await dialog.getByLabel("Account type",{exact:true}).selectOption("Prospect");
  await dialog.getByText("Billing address",{exact:true}).click();
  await dialog.locator("#account-field-billing_city").fill("Delhi");
  await dialog.getByText("Shipping address",{exact:true}).click();
  await dialog.getByRole("button",{name:"Copy billing address",exact:true}).click();
  await expect(dialog.locator("#account-field-shipping_city")).toHaveValue("Delhi");
  await dialog.getByRole("button",{name:"Create account",exact:true}).click();
  await expect(dialog.getByRole("alert")).toContainText("Simulated preview failure");
  await expect(dialog.getByLabel("Account name *",{exact:true})).toHaveValue("Preview Company");
  await dialog.getByRole("button",{name:"Create account",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button",{name:"Edit Preview Company",exact:true}).click();
  const edit=page.getByRole("dialog",{name:"Edit account",exact:true});
  await expect(edit.getByLabel("Account type",{exact:true})).toHaveValue("Prospect");
  await edit.getByText("Shipping address",{exact:true}).click();
  await expect(edit.locator("#account-field-shipping_city")).toHaveValue("Delhi");
  await edit.locator("#account-field-shipping_city").fill("Mumbai");
  await edit.getByRole("button",{name:"Save account",exact:true}).click();
  await expect(edit).toHaveCount(0);
  await page.getByRole("button",{name:"Edit Preview Company",exact:true}).click();
  await edit.getByText("Shipping address",{exact:true}).click();
  await expect(edit.locator("#account-field-shipping_city")).toHaveValue("Mumbai");
  await edit.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(edit).toHaveCount(0);
});

test("view-only account preview does not expose account mutation actions", async ({page})=>{
  await page.goto("/dev/contacts-preview?clean=1&creationContext=accounts&accountAccess=view");
  await expect(page.getByRole("heading",{name:"Accounts",exact:true})).toBeVisible();
  await expect(page.getByText("Meridian Hospitality Group",{exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"New account",exact:true})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Edit Meridian Hospitality Group",exact:true})).toHaveCount(0);
});

test("account creation mobile draft dismissal protects unsaved values",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.setViewportSize({width:360,height:800});
  await page.goto("/dev/contacts-preview?clean=1&creationContext=accounts");
  await page.getByRole("button",{name:"New account",exact:true}).first().click();
  const dialog=page.getByRole("dialog",{name:"New account",exact:true});
  await dialog.getByLabel("Account name *",{exact:true}).fill("Unsaved company");
  expect(await dialog.locator(".creation-body").evaluate(node=>node.scrollWidth<=node.clientWidth)).toBe(true);
  page.once("dialog",prompt=>prompt.dismiss());
  await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(dialog.getByLabel("Account name *",{exact:true})).toHaveValue("Unsaved company");
  page.once("dialog",prompt=>prompt.accept());
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("guided opportunity panel validates, retains failed draft and edits saved deal",async({page})=>{
  await page.goto("/dev/contacts-preview?creationContext=opportunities");
  await page.getByRole("button",{name:"Fail next write",exact:true}).click();
  await page.getByRole("button",{name:"New opportunity",exact:true}).first().click();
  const dialog=page.getByRole("dialog",{name:"New opportunity",exact:true});
  await expect(dialog.getByLabel("Opportunity name *",{exact:true})).toBeFocused();
  await dialog.getByRole("button",{name:"Create opportunity",exact:true}).click();
  await expect(dialog.getByText("Enter an opportunity name.",{exact:true})).toBeVisible();
  await dialog.getByLabel("Opportunity name *",{exact:true}).fill("Preview deal");
  await dialog.getByLabel("Close date *",{exact:true}).fill("2027-01-15");
  await dialog.getByRole("navigation",{name:"Opportunity creation sections"}).getByRole("button",{name:"Commercial details",exact:true}).click();
  await expect(dialog.getByRole("heading",{name:"Commercial details",exact:true})).toBeFocused();
  await dialog.getByLabel("Deal value",{exact:true}).fill("1500.50");
  await dialog.getByLabel("Currency code",{exact:true}).fill("INR");
  await expect(dialog.getByRole("complementary",{name:"Opportunity preview"})).toContainText("INR 1500.50");
  await dialog.getByRole("button",{name:"Create opportunity",exact:true}).click();
  await expect(dialog.getByRole("alert")).toContainText("Simulated preview failure");
  await expect(dialog.getByLabel("Deal value",{exact:true})).toHaveValue("1500.50");
  await dialog.getByRole("button",{name:"Create opportunity",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button",{name:"Edit Preview deal",exact:true}).click();
  const edit=page.getByRole("dialog",{name:"Edit opportunity",exact:true});
  await expect(edit.getByLabel("Deal value",{exact:true})).toHaveValue("1500.50");
  await edit.getByLabel("Next step",{exact:true}).fill("Send proposal");
  await edit.getByRole("button",{name:"Save opportunity",exact:true}).click();
  await expect(edit).toHaveCount(0);
  await page.getByRole("button",{name:"Edit Preview deal",exact:true}).click();
  await expect(edit.getByLabel("Next step",{exact:true})).toHaveValue("Send proposal");
  await edit.getByRole("button",{name:"Cancel",exact:true}).click();
});

test("account opportunity entry retains context and refreshes account opportunities",async({page})=>{
  await page.goto("/dev/contacts-preview?clean=1&creationContext=account-opportunity");
  await expect(page.getByRole("heading",{name:"Meridian Hospitality Group",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"New Opportunity",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"New opportunity",exact:true});
  await expect(dialog.getByLabel("Linked account",{exact:true})).toHaveValue("preview-account-meridian");
  await dialog.getByLabel("Opportunity name *",{exact:true}).fill("Account-linked deal");
  await dialog.getByLabel("Close date *",{exact:true}).fill("2027-01-15");
  await dialog.getByRole("button",{name:"Create opportunity",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Opportunities (1)",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Opportunities (1)",exact:true}).click();
  await expect(page.getByRole("region",{name:"Account opportunities",exact:true}).getByText("Account-linked deal",{exact:true})).toBeVisible();
});

test("view-only opportunity preview hides creation and mobile draft can be discarded",async({page})=>{
  await page.goto("/dev/contacts-preview?clean=1&creationContext=opportunities&opportunityAccess=view");
  await expect(page.getByRole("heading",{name:"Opportunities",exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"New opportunity",exact:true})).toHaveCount(0);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.setViewportSize({width:360,height:800});
  await page.goto("/dev/contacts-preview?clean=1&creationContext=opportunities");
  await page.getByRole("button",{name:"New opportunity",exact:true}).first().click();
  const dialog=page.getByRole("dialog",{name:"New opportunity",exact:true});
  await dialog.getByLabel("Opportunity name *",{exact:true}).fill("Unsaved");
  expect(await dialog.locator(".creation-body").evaluate(node=>node.scrollWidth<=node.clientWidth)).toBe(true);
  page.once("dialog",prompt=>prompt.dismiss());
  await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(dialog.getByLabel("Opportunity name *",{exact:true})).toHaveValue("Unsaved");
  page.once("dialog",prompt=>prompt.accept());
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("project compact panel validates location, retries failed save and edits existing record",async({page})=>{
  await page.goto("/dev/contacts-preview?creationContext=projects");
  await page.getByRole("button",{name:"Fail next write",exact:true}).click();
  await page.getByRole("button",{name:"New project",exact:true}).first().click();
  const dialog=page.getByRole("dialog",{name:"New project",exact:true});
  await expect(dialog.getByLabel("Location *",{exact:true})).toBeFocused();
  await dialog.getByRole("button",{name:"Create project",exact:true}).click();
  await expect(dialog.getByText("Enter a location.",{exact:true})).toBeVisible();
  await dialog.getByLabel("Location *",{exact:true}).fill("Delhi");
  await dialog.getByLabel("Project name",{exact:true}).fill("Preview project");
  await dialog.getByLabel("Project date",{exact:true}).fill("2027-01-15");
  await dialog.getByLabel("Type",{exact:true}).selectOption("OUTBOUND");
  await dialog.getByRole("button",{name:"Create project",exact:true}).click();
  await expect(dialog.getByRole("alert")).toContainText("Simulated preview failure");
  await expect(dialog.getByLabel("Project name",{exact:true})).toHaveValue("Preview project");
  await dialog.getByRole("button",{name:"Create project",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button",{name:"Edit Preview project",exact:true}).click();
  const edit=page.getByRole("dialog",{name:"Edit project",exact:true});
  await expect(edit.getByLabel("Project date",{exact:true})).toHaveValue("2027-01-15");
  await expect(edit.getByLabel("Type",{exact:true})).toHaveValue("OUTBOUND");
  await edit.getByLabel("Status",{exact:true}).selectOption("INACTIVE");
  await edit.getByRole("button",{name:"Save project",exact:true}).click();
  await expect(edit).toHaveCount(0);
  await page.getByRole("button",{name:"Edit Preview project",exact:true}).click();
  await expect(edit.getByLabel("Status",{exact:true})).toHaveValue("INACTIVE");
  await edit.getByRole("button",{name:"Cancel",exact:true}).click();
});
test("view-only project preview hides create and edit controls",async({page})=>{
  await page.goto("/dev/contacts-preview?clean=1&creationContext=projects&projectAccess=view");
  await expect(page.getByText("Digital Transformation",{exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"New project",exact:true})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Edit Digital Transformation",exact:true})).toHaveCount(0);
});
test("project mobile panel retains dirty draft until confirmed dismissal",async({page})=>{
  await page.setViewportSize({width:360,height:800});await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/dev/contacts-preview?clean=1&creationContext=projects");
  const trigger=page.getByRole("button",{name:"New project",exact:true}).first();
  await trigger.click();
  const dialog=page.getByRole("dialog",{name:"New project",exact:true});
  await dialog.getByLabel("Location *",{exact:true}).fill("Unsaved");
  expect(await dialog.locator(".creation-body").evaluate(node=>node.scrollWidth<=node.clientWidth)).toBe(true);
  page.once("dialog",prompt=>prompt.dismiss());
  await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(dialog.getByLabel("Location *",{exact:true})).toHaveValue("Unsaved");
  page.once("dialog",prompt=>prompt.accept());
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("campaign instant dialog validates, retries and edits owner and name",async({page})=>{
  await page.goto("/dev/contacts-preview?creationContext=campaigns");
  await page.getByRole("button",{name:"Fail next write",exact:true}).click();
  await page.getByRole("button",{name:"New campaign",exact:true}).first().click();
  const dialog=page.getByRole("dialog",{name:"New campaign",exact:true});
  await expect(dialog.getByLabel("Campaign name *",{exact:true})).toBeFocused();
  await expect(dialog.getByLabel("Owner",{exact:true})).toHaveValue("preview-user");
  await dialog.getByRole("button",{name:"Create campaign",exact:true}).click();
  await expect(dialog.getByText("Enter a campaign name.",{exact:true})).toBeVisible();
  await dialog.getByLabel("Campaign name *",{exact:true}).fill("Preview campaign");
  await dialog.getByLabel("Owner",{exact:true}).selectOption("preview-user-2");
  await dialog.getByRole("button",{name:"Create campaign",exact:true}).click();
  await expect(dialog.getByRole("alert")).toContainText("Simulated preview failure");
  await expect(dialog.getByLabel("Owner",{exact:true})).toHaveValue("preview-user-2");
  await dialog.getByRole("button",{name:"Create campaign",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button",{name:"Edit Preview campaign",exact:true}).click();
  const edit=page.getByRole("dialog",{name:"Edit campaign",exact:true});
  await expect(edit.getByLabel("Owner",{exact:true})).toHaveValue("preview-user-2");
  await edit.getByLabel("Campaign name *",{exact:true}).fill("Renamed campaign");
  await edit.getByRole("button",{name:"Save campaign",exact:true}).click();
  await expect(edit).toHaveCount(0);
  await page.getByRole("button",{name:"Edit Renamed campaign",exact:true}).click();
  await expect(edit.getByLabel("Owner",{exact:true})).toHaveValue("preview-user-2");
  await edit.getByRole("button",{name:"Cancel",exact:true}).click();
});
test("view-only campaign preview hides mutation actions",async({page})=>{
  await page.goto("/dev/contacts-preview?clean=1&creationContext=campaigns&campaignAccess=view");
  await expect(page.getByText("Hospitality Outreach 2026",{exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"New campaign",exact:true})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Edit Hospitality Outreach 2026",exact:true})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"New email",exact:true})).toHaveCount(0);
});
test("campaign mobile instant dialog protects draft and restores focus",async({page})=>{
  await page.setViewportSize({width:360,height:800});await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/dev/contacts-preview?clean=1&creationContext=campaigns");
  const trigger=page.getByRole("button",{name:"New campaign",exact:true}).first();
  await trigger.click();
  const dialog=page.getByRole("dialog",{name:"New campaign",exact:true});
  await dialog.getByLabel("Campaign name *",{exact:true}).fill("Unsaved");
  const bounds=await dialog.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.x+bounds.width).toBeLessThanOrEqual(360);
  await expect(dialog.getByRole("button",{name:"Create campaign",exact:true})).toBeInViewport();
  page.once("dialog",prompt=>prompt.dismiss());
  await dialog.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(dialog.getByLabel("Campaign name *",{exact:true})).toHaveValue("Unsaved");
  page.once("dialog",prompt=>prompt.accept());
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

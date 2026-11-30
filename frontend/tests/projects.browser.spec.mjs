import {readFile} from "node:fs/promises";
import {test,expect} from "@playwright/test";
const path="/dev/projects-preview?clean=1";
test("native project listing searches from page two and resets selection",async({page})=>{
 await page.goto(path);await expect(page.getByRole("button",{name:"Atlas",exact:true})).toBeVisible();
 await expect(page.getByText("Showing 1–20 of 28 projects")).toBeVisible();
 await page.getByRole("checkbox",{name:"Select Atlas",exact:true}).check();await expect(page.getByText("1 selected",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Next page",exact:true}).click();await expect(page.getByText("Showing 21–28 of 28 projects")).toBeVisible();
 await expect(page.getByText("1 selected",{exact:true})).toHaveCount(0);
 await page.getByRole("searchbox",{name:"Search projects"}).fill("Atlas");await expect(page.getByText("Showing 1–1 of 1 projects")).toBeVisible();
 const menu=page.getByRole("button",{name:"Actions for Atlas"});await menu.click();await expect(page.getByRole("button",{name:"View project",exact:true})).toBeFocused();await page.keyboard.press("Escape");await expect(menu).toBeFocused();
});
test("empty, retry, readonly, responsive",async({page})=>{
 await page.goto(path+"&empty=1");await expect(page.getByText("No projects yet",{exact:true})).toBeVisible();
 await page.goto(path+"&error=1");await expect(page.getByText("Unable to load projects",{exact:true})).toBeVisible();await page.getByRole("button",{name:"Retry"}).click();await expect(page.getByRole("button",{name:"Atlas",exact:true})).toBeVisible();
 for(const width of [360,768,1440]){await page.setViewportSize({width,height:900});await page.goto(path+"&readonly=1");await expect(page.getByRole("button",{name:"Atlas",exact:true})).toBeVisible();await expect(page.getByRole("button",{name:"New project",exact:true})).toHaveCount(0);expect(await page.locator(".pl-page").evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);}
});
test("detail deep link failure can return to listing",async({page})=>{await page.goto(path+"&project_id=unknown");await page.getByRole("button",{name:"Back to projects"}).click();await expect(page.getByRole("button",{name:"Atlas",exact:true})).toBeVisible();});

test("compound project filters find records outside the initial page; sort and clear reset selection",async({page})=>{
 await page.goto(path);await expect(page.getByText("Showing 1–20 of 28 projects")).toBeVisible();
 await page.getByRole("checkbox",{name:"Select Atlas",exact:true}).check();
 await page.getByRole("button",{name:"Active",exact:true}).click();
 await expect(page.getByRole("button",{name:"Active",exact:true})).toHaveAttribute("aria-pressed","true");
 await expect(page.getByText("1 selected",{exact:true})).toHaveCount(0);
 const filter=page.getByRole("button",{name:"Filter",exact:true});
 await expect(filter).toHaveAccessibleDescription("1 active filter");
 await filter.click();
 await expect(filter).toHaveAttribute("aria-expanded","true");
 await page.getByRole("combobox",{name:"Filter by type"}).selectOption("INBOUND");
 await expect(filter).toHaveAccessibleDescription("2 active filters");
 await page.getByRole("searchbox",{name:"Filter by location"}).fill("Mumbai");
 await page.getByLabel("Project date to",{exact:true}).fill("2026-11-10");
 await expect(page.getByText("Showing 1–2 of 2 projects")).toBeVisible();
 await expect(page.getByRole("button",{name:"Example project 21",exact:true})).toBeVisible();
 await page.getByRole("combobox",{name:"Sort projects"}).selectOption("date_asc");
 await expect(page.getByRole("table",{name:"Projects"}).locator("tbody tr").first()).toContainText("Example project 25");
 await page.getByLabel("Project date from",{exact:true}).fill("2026-11-12");
 await expect(page.getByRole("alert")).toContainText("Invalid date range");
 await page.getByRole("button",{name:"Remove From date filter"}).click();
 await expect(page.getByText("Showing 1–2 of 2 projects")).toBeVisible();
 await page.getByRole("button",{name:"Clear filters",exact:true}).click();
 await expect(page.getByText("Showing 1–20 of 28 projects")).toBeVisible();
 await expect(page.getByRole("button",{name:"All projects",exact:true})).toHaveAttribute("aria-pressed","true");
 await page.getByRole("combobox",{name:"Filter by status"}).selectOption("unset");
 await expect(page.getByText("Showing 1–1 of 1 projects")).toBeVisible();
 await expect(page.getByRole("button",{name:"Example project 28",exact:true})).toBeVisible();
});
test("filters fit narrow viewport and respect reduced motion; Escape restores focus",async({page})=>{
 await page.setViewportSize({width:360,height:900});await page.emulateMedia({reducedMotion:"reduce"});await page.goto(path);
 await expect(page.getByRole("button",{name:"Atlas",exact:true})).toBeVisible();
 const filter=page.getByRole("button",{name:"Filter",exact:true});await filter.click();
 const location=page.getByRole("searchbox",{name:"Filter by location"});await location.focus();await page.keyboard.press("Escape");
 await expect(filter).toBeFocused();await expect(filter).toHaveAttribute("aria-expanded","false");
 expect(await page.locator(".pl-page").evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
 expect(await page.locator(".pl-views .cl-view-indicator").evaluate(node=>getComputedStyle(node).transitionDuration)).toBe("0s");
});

test("project relationship context respects independent grants and unavailable versus zero",async({page})=>{
 await page.goto(path);
 const row=page.getByRole("row").filter({has:page.getByRole("button",{name:"Atlas",exact:true})});
 await expect(row.locator('[aria-label="Contacts: 2"]')).toBeVisible();
 await expect(row.locator('[aria-label="Open opportunities: 1"]')).toBeVisible();
 const zero=page.getByRole("row").filter({has:page.getByRole("button",{name:"Meridian",exact:true})});
 await expect(zero.locator('[aria-label="Contacts: 0"]')).toBeVisible();
 await expect(zero.locator('[aria-label="Open opportunities: 0"]')).toBeVisible();
 await page.goto(path+"&relationships=contacts");
 await expect(row.locator('[aria-label="Contacts: 2"]')).toBeVisible();
 await expect(row.getByText("Open opportunities",{exact:true})).toHaveCount(0);
 await page.goto(path+"&relationships=opportunities");
 await expect(row.locator('[aria-label="Open opportunities: 1"]')).toBeVisible();
 await expect(row.getByText("Contacts",{exact:true})).toHaveCount(0);
 await page.goto(path+"&readonly=1");
 await expect(row).toBeVisible();
 await expect(page.getByRole("columnheader",{name:"Relationships",exact:true})).toHaveCount(0);
 await page.goto(path+"&relationships=unavailable");
 await expect(row.locator('[aria-label="Contacts: Unavailable"]')).toBeVisible();
 await expect(row.locator('[aria-label="Open opportunities: Unavailable"]')).toBeVisible();
 for(const width of [360,768,1440]){
   await page.setViewportSize({width,height:900});
   await expect(row.locator('[aria-label="Contacts: Unavailable"]')).toBeVisible();
   expect(await page.locator(".pl-page").evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
 }
});

test("read-only project export has exact page and selected scope in both formats",async({page})=>{
 await page.goto(path+"&readonly=1");
 const select=page.getByRole("checkbox",{name:"Select Atlas",exact:true});await expect(select).toBeVisible();
 await page.getByRole("button",{name:"Export page",exact:true}).click();
 const [full]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"CSV (.csv)",exact:true}).click()]);
 expect(full.suggestedFilename()).toBe("projects-page-1.csv");
 const fullText=await readFile(await full.path(),"utf8");
 expect(fullText).toContain('"Name","Type","Location","Date","Status"');expect(fullText).toContain("Atlas");expect(fullText).toContain("Meridian");expect(fullText).not.toContain("Example project 21");
 await select.check();expect(await page.getByRole("checkbox",{name:"Select all projects on this page"}).evaluate(node=>node.indeterminate)).toBe(true);
 await expect(page.getByRole("button",{name:"Delete selected",exact:true})).toHaveCount(0);
 const selected=page.getByRole("button",{name:"Export selected",exact:true});
 await selected.click();await page.keyboard.press("Escape");await expect(selected).toBeFocused();await selected.click();
 const [xlsx]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Excel (.xlsx)",exact:true}).click()]);
 expect(xlsx.suggestedFilename()).toBe("projects-selected.xlsx");
 const bytes=await readFile(await xlsx.path());expect(bytes.readUInt32LE(0)).toBe(0x04034b50);expect(bytes.toString()).toContain("VSPH | Projects");expect(bytes.toString()).toContain("Atlas");expect(bytes.toString()).not.toContain("Meridian");
 await selected.click();const [csv]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"CSV (.csv)",exact:true}).click()]);
 expect(csv.suggestedFilename()).toBe("projects-selected.csv");const text=await readFile(await csv.path(),"utf8");expect(text).toContain("Atlas");expect(text).not.toContain("Meridian");
});
test("partial project deletion retains failed visible selection and retries",async({page})=>{
 await page.goto(path+"&failDelete=1");await page.getByRole("checkbox",{name:"Select Atlas",exact:true}).check();await page.getByRole("checkbox",{name:"Select Meridian",exact:true}).check();
 page.once("dialog",dialog=>dialog.accept());await page.getByRole("button",{name:"Delete selected",exact:true}).click();
 await expect(page.getByText("Showing 1–20 of 27 projects")).toBeVisible();await expect(page.getByRole("checkbox",{name:"Select Meridian",exact:true})).toBeChecked();await expect(page.getByText("1 selected",{exact:true})).toBeVisible();await expect(page.getByRole("button",{name:"Atlas",exact:true})).toHaveCount(0);
 page.once("dialog",dialog=>dialog.accept());await page.getByRole("button",{name:"Delete selected",exact:true}).click();
 await expect(page.getByText("Showing 1–20 of 26 projects")).toBeVisible();await expect(page.getByRole("button",{name:"Meridian",exact:true})).toHaveCount(0);await expect(page.getByRole("button",{name:"Delete selected",exact:true})).toHaveCount(0);
});

test("delayed earlier project search cannot replace a newer result",async({page})=>{
 await page.goto(path+"&holdSearch=1");await expect(page.getByRole("button",{name:"Atlas",exact:true})).toBeVisible();
 await page.evaluate(()=>{window.addEventListener("projects-preview-held",()=>{document.documentElement.dataset.projectHeld="yes";},{once:true});});
 const search=page.getByRole("searchbox",{name:"Search projects"});
 await search.fill("Atlas");await expect(page.locator("html")).toHaveAttribute("data-project-held","yes");
 await search.fill("Meridian");await expect(page.getByRole("button",{name:"Meridian",exact:true})).toBeVisible();await expect(page.getByRole("button",{name:"Atlas",exact:true})).toHaveCount(0);
 await page.evaluate(async()=>{window.dispatchEvent(new Event("projects-preview-release"));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
 await expect(page.getByRole("button",{name:"Meridian",exact:true})).toBeVisible();await expect(page.getByRole("button",{name:"Atlas",exact:true})).toHaveCount(0);
});
test("detail actions are accessible, UTC dates consistent and restricted activity hidden",async({page})=>{
 await page.goto(path+"&project_id=preview-project-1");
 await expect(page.getByRole("heading",{name:"Atlas",exact:true})).toBeVisible();
 await expect(page.getByText("28 Nov 2026",{exact:true}).first()).toBeVisible();
 const trigger=page.getByRole("button",{name:"Project actions",exact:true});await trigger.click();
 const edit=page.getByRole("button",{name:"Edit Project",exact:true});await expect(edit).toBeFocused();
 expect(await edit.evaluate(node=>Boolean(node.parentElement.closest("button")))).toBe(false);
 await page.keyboard.press("Escape");await expect(trigger).toBeFocused();await expect(trigger).toHaveAttribute("aria-expanded","false");
 await trigger.click();await page.getByRole("heading",{name:"Atlas",exact:true}).click();await expect(trigger).toHaveAttribute("aria-expanded","false");
 await page.getByRole("button",{name:"Activity",exact:true}).click();await expect(page.getByText("Synthetic call",{exact:true})).toBeVisible();
 await page.goto(path+"&readonly=1&project_id=preview-project-1");await expect(page.getByRole("heading",{name:"Atlas",exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Project actions",exact:true})).toHaveCount(0);await expect(page.getByRole("button",{name:"Activity",exact:true})).toHaveCount(0);
});
test("detail delete confirms receipt and returns to refreshed list",async({page})=>{
 await page.goto(path+"&project_id=preview-project-1");await expect(page.getByRole("heading",{name:"Atlas",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Project actions",exact:true}).click();
 page.once("dialog",dialog=>dialog.accept());await page.getByRole("button",{name:"Delete Project",exact:true}).click();
 await expect(page.getByText("Showing 1–20 of 27 projects")).toBeVisible();await expect(page.getByRole("button",{name:"Atlas",exact:true})).toHaveCount(0);
});

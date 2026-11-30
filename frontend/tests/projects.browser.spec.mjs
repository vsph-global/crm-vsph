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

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

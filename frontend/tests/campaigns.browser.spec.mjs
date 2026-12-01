import {test,expect} from "@playwright/test";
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

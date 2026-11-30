import {test,expect} from "@playwright/test";
const path="/dev/opportunities-preview?clean=1";
test("listing search stage pagination and selection",async({page})=>{
  await page.goto(path);
  await expect(page.getByText("Showing 1–20 of 28 opportunities")).toBeVisible();
  await page.getByRole("checkbox",{name:"Select Enterprise partnership",exact:true}).check();
  await expect(page.getByText("1 selected",{exact:true})).toBeVisible();
  await expect(page.getByRole("checkbox",{name:"Select all opportunities on this page"})).toHaveJSProperty("indeterminate",true);
  await page.getByRole("button",{name:"Next page"}).click();
  await expect(page.getByText("Showing 21–28 of 28 opportunities")).toBeVisible();
  await expect(page.getByText("1 selected",{exact:true})).toHaveCount(0);
  await page.getByRole("searchbox",{name:"Search opportunities"}).fill("Final pilot");
  await expect(page.getByText("Showing 1–1 of 1 opportunities")).toBeVisible();
  await page.getByRole("button",{name:"Clear search"}).click();
  await page.getByRole("button",{name:"Filter",exact:true}).click();
  await page.getByRole("combobox",{name:"Filter by stage"}).selectOption("CLOSED_WON");
  await expect(page.getByText("Showing 1–5 of 5 opportunities")).toBeVisible();
});
test("empty, failure, retry and read-only",async({page})=>{
  await page.goto(path+"&empty=1");await expect(page.getByText("No opportunities yet")).toBeVisible();
  await page.goto(path+"&error=1");await expect(page.getByText("Unable to load opportunities")).toBeVisible();
  await page.getByRole("button",{name:"Retry"}).click();await expect(page.getByRole("button",{name:"Enterprise partnership",exact:true})).toBeVisible();
  await page.goto(path+"&readonly=1");await expect(page.getByRole("button",{name:"Enterprise partnership",exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"New opportunity"})).toHaveCount(0);
  const menu=page.getByRole("button",{name:"Actions for Enterprise partnership"});
  await menu.click();await expect(page.getByRole("button",{name:"View opportunity"})).toBeFocused();
  await expect(page.getByRole("button",{name:"Delete opportunity"})).toHaveCount(0);
  await page.keyboard.press("Escape");await expect(menu).toBeFocused();
});
test("responsive selection and reduced motion",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  for(const width of [360,768,1440]){
    await page.setViewportSize({width,height:900});await page.goto(path);
    await expect(page.getByRole("button",{name:"Enterprise partnership",exact:true})).toBeVisible();
    expect(await page.locator(".ol-page").evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
    const select=page.getByRole("checkbox",{name:"Select all opportunities on this page"});
    await select.check();await expect(page.getByText("20 selected")).toBeVisible();
    expect(await select.evaluate(node=>getComputedStyle(node).transitionDuration)).toBe("0s");
  }
});

test("personal views and compound discovery query the entire dataset",async({page})=>{
  await page.goto(path);
  await expect(page.getByText("Showing 1–20 of 28 opportunities")).toBeVisible();
  await page.getByRole("checkbox",{name:"Select Enterprise partnership",exact:true}).check();
  await page.getByRole("button",{name:"My opportunities",exact:true}).click();
  await expect(page.getByText("Showing 1–14 of 14 opportunities")).toBeVisible();
  await expect(page.getByText("1 selected",{exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Filter",exact:true}).click();
  await page.getByRole("combobox",{name:"Filter by stage"}).selectOption("PITCH_DONE");
  await expect(page.getByText("Showing 1–5 of 5 opportunities")).toBeVisible();
  await page.getByLabel("Close from",{exact:true}).fill("2026-12-20");
  await expect(page.getByText("Showing 1–1 of 1 opportunities")).toBeVisible();
  await expect(page.getByRole("button",{name:"Security review",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Clear filters",exact:true}).click();
  await expect(page.getByText("Showing 1–14 of 14 opportunities")).toBeVisible();
  await page.getByRole("button",{name:"All opportunities",exact:true}).click();
  await page.getByRole("combobox",{name:"Sort opportunities"}).selectOption("close_desc");
  await expect(page.locator(".ol-table tbody tr").first()).toContainText("Final pilot");
  await page.getByRole("searchbox",{name:"Search opportunities"}).fill("Northstar Solutions");
  await expect(page.getByRole("button",{name:"Annual service contract",exact:true})).toBeVisible();
  await page.goto(path+"&readonly=1");
  await page.getByRole("button",{name:"Filter",exact:true}).click();
  await expect(page.getByRole("combobox",{name:"Filter by account"})).toHaveCount(0);
});

test("commercial context, permission-safe links, deep link and return",async({page})=>{
  await page.goto(path);
  const row=page.getByRole("row").filter({has:page.getByRole("button",{name:"Enterprise partnership",exact:true})});
  await expect(row.getByText("INR 12,500.50",{exact:true})).toBeVisible();
  await expect(row.getByText("Next: Send proposal",{exact:true})).toBeVisible();
  await expect(row.getByRole("link",{name:"Meridian Technologies",exact:true})).toHaveAttribute("href","/v2/accounts?account_id=preview-linked-0");
  await expect(row.getByRole("link",{name:"Riya Sharma",exact:true})).toHaveAttribute("href","/v2/contacts?contact_id=preview-contact-0");
  await expect(page.getByText("USD 0.00",{exact:true})).toBeVisible();
  await page.getByRole("searchbox",{name:"Search opportunities"}).fill("Enterprise partnership");
  await expect(page.getByText("Showing 1–1 of 1 opportunities")).toBeVisible();
  await page.getByRole("button",{name:"Enterprise partnership",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Enterprise partnership",exact:true})).toBeVisible();
  await expect(page.getByText("INR 12,500.50",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Back to opportunities"}).click();
  await expect(page.getByRole("searchbox",{name:"Search opportunities"})).toHaveValue("Enterprise partnership");
  await expect(page.getByText("Showing 1–1 of 1 opportunities")).toBeVisible();
  await page.goto(path+"&readonly=1&opportunity_id=preview-opportunity-1");
  await expect(page.getByRole("heading",{name:"Enterprise partnership",exact:true})).toBeVisible();
  await expect(page.getByRole("link",{name:"Meridian Technologies",exact:true})).toHaveCount(0);
  await expect(page.getByRole("link",{name:"Riya Sharma",exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Back to opportunities"}).click();
  await expect(page.getByRole("columnheader",{name:"Related records"})).toHaveCount(0);
  await page.goto(path+"&opportunity_id=missing");
  await expect(page.getByText("Opportunity not found.",{exact:true})).toBeVisible();
});

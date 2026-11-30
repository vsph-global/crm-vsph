import {test,expect} from "@playwright/test";
const path="/dev/accounts-preview?clean=1";
test("account list search, pagination, selection and CSV use actual React controls",async({page})=>{
  await page.goto(path);
  await expect(page.getByRole("button",{name:"Apex Technologies",exact:true})).toBeVisible();
  await expect(page.getByText("Showing 1–20 of 28 accounts")).toBeVisible();
  await page.getByRole("checkbox",{name:"Select Apex Technologies",exact:true}).check();
  await expect(page.getByText("1 selected",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Next page",exact:true}).click();
  await expect(page.getByText("Showing 21–28 of 28 accounts")).toBeVisible();
  await expect(page.getByText("1 selected",{exact:true})).toHaveCount(0);
  await page.getByRole("searchbox",{name:"Search accounts",exact:true}).fill("Apex");
  await expect(page.getByText("Showing 1–1 of 1 accounts")).toBeVisible();
  const [download]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Export page",exact:true}).click()]);
  expect(download.suggestedFilename()).toBe("accounts-page-1.csv");
  const menu=page.getByRole("button",{name:"Actions for Apex Technologies"});
  await menu.click();
  await expect(page.getByRole("button",{name:"View account",exact:true})).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(page.getByRole("button",{name:"View account",exact:true})).toHaveCount(0);
});
test("empty and recoverable failure are distinct",async({page})=>{
  await page.goto(path+"&empty=1");
  await expect(page.getByText("No accounts yet",{exact:true})).toBeVisible();
  await page.goto(path+"&error=1");
  await expect(page.getByText("Unable to load accounts",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Retry",exact:true}).click();
  await expect(page.getByRole("button",{name:"Apex Technologies",exact:true})).toBeVisible();
});
test("listing fits narrow, tablet and desktop shell and select-page remains accessible",async({page})=>{
  for(const width of [360,768,1440]){
    await page.setViewportSize({width,height:900});
    await page.goto(path);
    await expect(page.getByRole("button",{name:"Apex Technologies",exact:true})).toBeVisible();
    const listing=page.locator(".al-page");
    expect(await listing.evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
    const select=page.getByRole("checkbox",{name:"Select all accounts on this page",exact:true});
    await expect(select).toBeVisible();
    await select.check();
    await expect(page.getByText("20 selected",{exact:true})).toBeVisible();
  }
});

test("personal and compound account filters reset selection and query the complete fixture dataset",async({page})=>{
  await page.goto(path);
  await expect(page.getByText("Showing 1–20 of 28 accounts")).toBeVisible();
  await page.getByRole("checkbox",{name:"Select Apex Technologies",exact:true}).check();
  await page.getByRole("button",{name:"My accounts",exact:true}).click();
  await expect(page.getByText("Showing 1–10 of 10 accounts")).toBeVisible();
  await expect(page.getByText("1 selected",{exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Filter",exact:true}).click();
  await page.getByRole("combobox",{name:"Filter by type"}).selectOption("CUSTOMER");
  await page.getByRole("combobox",{name:"Filter by status"}).selectOption("ACTIVE");
  await expect(page.getByRole("button",{name:"Remove Type filter"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Remove Status filter"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Apex Technologies",exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Crest Financial",exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Clear filters",exact:true}).click();
  await page.getByRole("button",{name:"All accounts",exact:true}).click();
  await page.getByRole("combobox",{name:"Sort accounts"}).selectOption("name_desc");
  await expect(page.getByRole("table",{name:"Accounts"}).locator("tbody tr").first()).toContainText("Willow Ventures");
  await page.getByRole("searchbox",{name:"Search accounts",exact:true}).fill("ACC-000028");
  await expect(page.getByText("Showing 1–1 of 1 accounts")).toBeVisible();
});

test("relationship context respects permissions and distinguishes unavailable from zero",async({page})=>{
  await page.goto(path);
  const row=page.getByRole("row").filter({has:page.getByRole("button",{name:"Apex Technologies",exact:true})});
  await expect(row).toContainText("Demo User");
  await expect(row.locator('[aria-label="Contacts: 1"]')).toBeVisible();
  await expect(row.locator('[aria-label="Open opportunities: 1"]')).toBeVisible();
  await page.goto(path+"&relationships=contacts");
  await expect(page.getByRole("button",{name:"Apex Technologies",exact:true})).toBeVisible();
  await expect(row.locator('[aria-label="Contacts: 1"]')).toBeVisible();
  await expect(row.getByText("Open opportunities",{exact:true})).toHaveCount(0);
  await page.goto(path+"&relationships=none");
  await expect(page.getByRole("button",{name:"Apex Technologies",exact:true})).toBeVisible();
  await expect(page.getByRole("columnheader",{name:"Relationships",exact:true})).toHaveCount(0);
  await page.goto(path+"&relationships=unavailable");
  await expect(row.locator('[aria-label="Contacts: Unavailable"]')).toBeVisible();
});

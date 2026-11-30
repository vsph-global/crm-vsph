import {readFile} from "node:fs/promises";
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
  await page.getByRole("button",{name:"Export page",exact:true}).click();
  const [download]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"CSV (.csv)",exact:true}).click()]);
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

test("read-only accounts can select and export but cannot delete",async({page})=>{
  await page.goto(path+"&relationships=none");
  await expect(page.getByRole("button",{name:"Apex Technologies",exact:true})).toBeVisible();
  await page.getByRole("checkbox",{name:"Select Apex Technologies",exact:true}).check();
  await expect(page.getByRole("button",{name:"Delete selected",exact:true})).toHaveCount(0);
  const trigger=page.getByRole("button",{name:"Export selected",exact:true});
  await trigger.click();await page.keyboard.press("Escape");await expect(trigger).toBeFocused();
  await trigger.click();
  const [excel]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Excel (.xlsx)",exact:true}).click()]);
  assertDownload(excel.suggestedFilename(),"accounts-selected.xlsx");
  const bytes=await readFile(await excel.path());
  expect(bytes.readUInt32LE(0)).toBe(0x04034b50);expect(bytes.toString()).toContain("Apex Technologies");expect(bytes.toString()).not.toContain("Meridian Industries");
  await trigger.click();
  const [csv]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"CSV (.csv)",exact:true}).click()]);
  assertDownload(csv.suggestedFilename(),"accounts-selected.csv");
  const text=await readFile(await csv.path(),"utf8");expect(text).toContain("Apex Technologies");expect(text).not.toContain("Meridian Industries");
});
function assertDownload(actual,expected){expect(actual).toBe(expected);}
test("partial delete leaves failed selection available for retry",async({page})=>{
  await page.goto(path+"&failDelete=1");
  await page.getByRole("checkbox",{name:"Select Apex Technologies",exact:true}).check();
  await page.getByRole("checkbox",{name:"Select Meridian Industries",exact:true}).check();
  page.once("dialog",dialog=>dialog.accept());
  await page.getByRole("button",{name:"Delete selected",exact:true}).click();
  await expect(page.getByText("Showing 1–20 of 27 accounts")).toBeVisible();
  await expect(page.getByRole("checkbox",{name:"Select Meridian Industries",exact:true})).toBeChecked();
  await expect(page.getByText("1 selected",{exact:true})).toBeVisible();
  page.once("dialog",dialog=>dialog.accept());
  await page.getByRole("button",{name:"Delete selected",exact:true}).click();
  await expect(page.getByText("Showing 1–20 of 26 accounts")).toBeVisible();
});

test("account detail entry, breadcrumb return and restricted relationship tabs",async({page})=>{
  await page.goto(path+"&relationships=none");
  await page.getByRole("button",{name:"Apex Technologies",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Apex Technologies",exact:true})).toBeVisible();
  await expect(page.getByRole("table",{name:"Accounts"})).toHaveCount(0);
  await expect(page.getByRole("button",{name:/^Contacts \(/})).toHaveCount(0);
  await expect(page.getByRole("button",{name:/^Opportunities \(/})).toHaveCount(0);
  await expect(page.getByText("RELATED CONTACTS",{exact:true})).toHaveCount(0);
  await page.getByRole("navigation",{name:"Breadcrumb"}).getByRole("link",{name:"Accounts"}).click();
  await expect(page.getByRole("heading",{name:"Accounts",exact:true})).toBeVisible();
  await page.goto(path+"&account_id=preview-account-1");
  await expect(page.getByRole("heading",{name:"Apex Technologies",exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:/^Contacts \(/})).toBeVisible();
  await page.goto(path+"&account_id=unknown");
  await expect(page.getByRole("button",{name:"Back to accounts",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Back to accounts",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Accounts",exact:true})).toBeVisible();
});

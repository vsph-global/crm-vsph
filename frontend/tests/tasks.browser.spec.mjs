import {test,expect} from "@playwright/test";
test("manager list has full totals, pagination and deadline filters",async({page})=>{
  await page.goto("/dev/tasks-preview?clean=1");
  await expect(page.locator(".tw-listbar")).toContainText("28 tasks");
  await expect(page.locator(".tw-task")).toHaveCount(20);
  await page.getByRole("button",{name:"Next",exact:true}).click();
  await expect(page.locator(".tw-task")).toHaveCount(8);
  for(const label of ["Deadline","Status","Priority","Assignee","Sort"]){
    await expect(page.getByRole("combobox",{name:label,exact:true})).toBeVisible();
  }
  await page.getByLabel("Status",{exact:true}).selectOption("BLOCKED");
  await expect(page.locator(".tw-task")).toHaveCount(7);
  await expect(page.locator(".tw-task .tw-status").first()).toContainText("Blocked");
  await page.getByRole("button",{name:"Reset filters"}).click();
  await page.getByRole("searchbox",{name:"Search tasks"}).fill("Follow up with Atlas");
  await expect(page.locator(".tw-task")).toHaveCount(1);
});
test("employee creates personal task and completes it; blocked move is unavailable",async({page})=>{
  await page.goto("/dev/tasks-preview?role=employee&clean=1");
  await expect(page.getByRole("button",{name:"All tasks",exact:true})).toHaveCount(0);
  await expect(page.locator(".tw-task")).toHaveCount(14);
  await expect(page.getByRole("button",{name:"Complete Research qualified prospects"})).toBeDisabled();
  await page.getByRole("button",{name:"New task",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"New task"});
  await expect(dialog.getByLabel("Assigned to",{exact:true})).toHaveCount(0);
  await dialog.getByLabel("Subject *",{exact:true}).fill("Personal test task");
  await dialog.getByRole("button",{name:"Create task",exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("searchbox",{name:"Search tasks"}).fill("Personal test task");
  await expect(page.locator(".tw-task")).toHaveCount(1);
  await expect(page.locator(".tw-assignee")).toContainText("Maya Rao");
  await page.getByRole("button",{name:"Complete Personal test task",exact:true}).click();
  await expect(page.getByRole("button",{name:"Completed: Personal test task",exact:true})).toBeVisible();
  await expect(page.locator(".tw-group[data-group=completed]")).toContainText("Personal test task");
});
test("manager composer assigns employee, restricted view prevents mutation",async({page})=>{
  await page.goto("/dev/tasks-preview?clean=1");
  await page.getByRole("button",{name:"New task",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"New task"});
  await dialog.getByLabel("Subject *",{exact:true}).fill("Assigned test task");
  await dialog.getByLabel("Assigned to",{exact:true}).selectOption("task-colleague");
  await dialog.getByRole("button",{name:"Create task",exact:true}).click();
  await page.getByRole("searchbox",{name:"Search tasks"}).fill("Assigned test task");
  await expect(page.locator(".tw-assignee")).toContainText("Arjun Mehta");
  await page.goto("/dev/tasks-preview?readonly=1&clean=1");
  await expect(page.getByRole("button",{name:"New task",exact:true})).toBeDisabled();
  await expect(page.getByRole("button",{name:/^Complete Follow up with Atlas$/})).toBeDisabled();
});
test("list and write failure recover, narrow layout and reduced motion",async({page})=>{
  await page.setViewportSize({width:360,height:800});await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/dev/tasks-preview?error=1&clean=1");
  await expect(page.getByRole("alert")).toContainText("Couldn't load tasks");
  await page.getByRole("button",{name:"Retry",exact:true}).click();
  await expect(page.locator(".tw-task").first()).toBeVisible();
  expect(await page.locator(".tw-page").evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await page.goto("/dev/tasks-preview?role=employee&failWrite=1&clean=1");
  await page.getByRole("searchbox",{name:"Search tasks"}).fill("Follow up with Atlas");
  const complete=page.getByRole("button",{name:"Complete Follow up with Atlas",exact:true});
  await complete.click();
  await expect(page.getByText("Simulated preview failure",{exact:true})).toBeVisible();
  await expect(complete).toBeEnabled();
  await complete.click();
  await expect(page.getByRole("button",{name:"Completed: Follow up with Atlas",exact:true})).toBeVisible();
});

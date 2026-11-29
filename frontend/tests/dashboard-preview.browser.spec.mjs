import { test, expect } from '@playwright/test';

test('real shell, all panels, date range, pipeline and task actions',async({page})=>{
  const backendRequests=[];
  page.on('request',r=>{if(r.url().includes('/api/'))backendRequests.push(r.url())});
  await page.goto('/dev/dashboard-preview');
  await expect(page.getByRole('heading',{name:'Sales dashboard'})).toBeVisible();
  await expect(page.getByRole('navigation',{name:'Navigation'})).toBeVisible();
  await expect(page.locator('.db-kpi')).toHaveCount(4);
  for(const name of ['Outreach activity','Opportunity pipeline',"Today's work queue",'Needs attention','Upcoming opportunities','Recent activity'])await expect(page.getByRole('heading',{name})).toBeVisible();
  const count=await page.locator('.db-kpi-value').first().textContent();
  await page.getByRole('button',{name:'30D',exact:true}).click();
  await expect(page.locator('.db-kpi-value').first()).not.toHaveText(count);
  await page.locator('.db-chart-target').first().focus();
  await expect(page.locator('.db-chart-tooltip')).toBeVisible();
  await page.getByRole('button',{name:/Follow up 8/}).click();
  await expect(page.locator('.db-opportunity-row')).toHaveCount(1);
  await page.getByRole('button',{name:'Clear filter'}).click();
  await page.getByRole('button',{name:'Overdue',exact:true}).click();
  await page.getByRole('button',{name:'Complete Follow up on discovery call'}).click();
  await expect(page.getByText('No tasks in this view.')).toBeVisible();
  await page.getByRole('button',{name:'Completed',exact:true}).click();
  await expect(page.locator('.db-task-list').getByText('Follow up on discovery call',{exact:true})).toBeVisible();
  expect(backendRequests).toEqual([]);
  expect(await page.evaluate(()=>localStorage.getItem('vsph_auth_token'))).toBeNull();
});
for(const width of [1920,1440,768,390])test('responsive '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/dev/dashboard-preview');
  await expect(page.getByRole('heading',{name:'Sales dashboard'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(page.locator('.db-root')).toBeVisible();
});
test('scenario states and role',async({page})=>{
  await page.goto('/dev/dashboard-preview?role=admin');
  await expect(page.getByRole('heading',{name:'Team dashboard'})).toBeVisible();
  await page.goto('/dev/dashboard-preview?scenario=restricted');
  await expect(page.getByText('Access restricted for this module.').first()).toBeVisible();
  await page.goto('/dev/dashboard-preview?scenario=empty');
  await expect(page.getByText('No open opportunities.')).toBeVisible();
  await page.goto('/dev/dashboard-preview?scenario=loading');
  await expect(page.getByText('Loading dashboard')).toBeAttached();
  await page.getByRole('button',{name:'Refresh',exact:true}).click();
  await expect(page.locator('.db-kpi')).toHaveCount(4);
  await page.goto('/dev/dashboard-preview?scenario=error');
  await expect(page.getByRole('alert')).toContainText('Dashboard unavailable');
  await page.getByRole('button',{name:'Try again'}).click();
  await expect(page.locator('.db-kpi')).toHaveCount(4);
});

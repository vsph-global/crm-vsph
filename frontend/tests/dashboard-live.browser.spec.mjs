import { test, expect } from '@playwright/test';
import { makeDashboardFixture } from '../src/dev/dashboardPreviewFixtures.js';
import { dashboardAccess } from '../src/components/dashboard/dashboardModel.js';

test('authenticated dashboard consumes overview, persists real API actions and avoids fixture fallback',async({page})=>{
  const sample={...makeDashboardFixture(),userName:'Live Tester',access:dashboardAccess(()=>true,()=>true,()=>true),target:null};
  const updates=[];
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,PATCH,PUT,OPTIONS','access-control-allow-headers':'authorization,content-type'};
  await page.addInitScript(()=>{localStorage.setItem('vsph_auth_token','mock-token');localStorage.setItem('vsph_user_role','SALES');localStorage.setItem('vsph_user_name','Live Tester');});
  await page.route('**/api/**',route=>route.fulfill({status:404,json:{success:false,message:'Unmocked API route'},headers}));
  await page.route('**/api/dashboard/overview',route=>route.fulfill({json:{success:true,data:sample},headers}));
  await page.route('**/api/tasks/task-1',async route=>{
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    updates.push(route.request().postDataJSON());
    sample.tasks[0]={...sample.tasks[0],done:true,status:'COMPLETED',progress:100};
    sample.daily.at(-1).completed++;
    return route.fulfill({json:{success:true},headers});
  });
  await page.route('**/api/dashboard/target',async route=>{
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    sample.target=route.request().postDataJSON().target;
    return route.fulfill({json:{success:true,data:{target:sample.target}},headers});
  });
  await page.goto('/v2/dashboard');
  await expect(page.getByRole('heading',{name:'Welcome back, Live'})).toBeVisible();
  await expect(page.locator('.db-kpi-value').first()).toHaveText('145');
  await expect(page.getByText('Local preview · Synthetic data')).toHaveCount(0);
  await page.getByRole('checkbox',{name:'Complete task: Follow up on discovery call'}).click();
  await expect(page.getByRole('checkbox',{name:'Complete task: Follow up on discovery call'})).toBeChecked();
  expect(updates).toEqual([{task_status:'COMPLETED',task_progress:100}]);
  await page.getByRole('button',{name:'Set daily target'}).click();
  await page.getByLabel('Calls per day').fill('25');
  await page.getByRole('button',{name:'Save target'}).click();
  await expect(page.getByRole('progressbar',{name:'Daily call target progress'})).toHaveAttribute('max','25');
  await page.unroute('**/api/dashboard/overview');
  await page.route('**/api/dashboard/overview',route=>route.fulfill({status:500,json:{success:false,message:'Database unavailable'},headers}));
  await page.getByRole('button',{name:'Refresh',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Database unavailable');
  await expect(page.locator('.db-kpi-value')).toHaveCount(0);
});
test('production dashboard route redirects when no session is present',async({page})=>{
  await page.goto('/v2/dashboard');
  await expect(page).toHaveURL(/\/v2\/login$/);
});

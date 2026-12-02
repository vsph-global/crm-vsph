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

for(const viewport of [{width:1680,height:806},{width:390,height:720}]){
  test('dashboard has one bounded vertical scroll area at '+viewport.width,async({page})=>{
    await page.setViewportSize(viewport);
    const sample={...makeDashboardFixture('admin'),userName:'Scroll Tester',access:dashboardAccess(()=>true,()=>true,()=>true),target:null};
    await page.addInitScript(()=>{
      localStorage.setItem('vsph_auth_token','mock-token');
      localStorage.setItem('vsph_user_role','ADMIN');
      localStorage.setItem('vsph_org_role','ORG_ADMIN');
      localStorage.setItem('vsph_user_name','Scroll Tester');
    });
    await page.route('**/api/**',route=>route.fulfill({status:404,json:{success:false,message:'Unmocked API route'}}));
    await page.route('**/api/dashboard/overview',route=>route.fulfill({json:{success:true,data:sample}}));
    await page.goto('/v2/dashboard');
    const main=page.locator('.db-shell-main');
    await expect(page.locator('.db-kpi')).toHaveCount(4);
    await expect(main).toHaveCSS('overscroll-behavior-y','contain');
    await expect(main.locator('..')).toHaveCSS('overflow-y','hidden');
    // Scrollable content must stay accessible, with the outer document stationary.
    expect(await main.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeGreaterThan(0);
    await main.evaluate(el=>{el.scrollTop=el.scrollHeight;});
    await expect.poll(()=>main.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThanOrEqual(2);
    const bounds=await main.boundingBox();
    await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
    await page.mouse.wheel(0,2000);
    await expect.poll(()=>page.evaluate(()=>Math.max(document.documentElement.scrollHeight,document.body.scrollHeight)-innerHeight)).toBeLessThanOrEqual(2);
    expect(await page.evaluate(()=>window.scrollY)).toBeLessThanOrEqual(1);
    const gap=await main.evaluate(el=>el.getBoundingClientRect().bottom-el.querySelector('.db-root').getBoundingClientRect().bottom);
    expect(gap).toBeGreaterThanOrEqual(-2);
    expect(gap).toBeLessThanOrEqual(48);
    await expect(page.getByRole('heading',{name:'Recent activity'})).toBeAttached();
    await expect(page.getByRole('navigation',{name:'Navigation'})).toBeInViewport();
  });
}

test('live performance explorer switches metrics locally and drops selection when access changes',async({page})=>{
  const sample={...makeDashboardFixture(),userName:'Live Tester',access:dashboardAccess(()=>true,()=>true,()=>true),target:null};
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,OPTIONS','access-control-allow-headers':'authorization,content-type'};
  let overviewRequests=0;
  await page.addInitScript(()=>{localStorage.setItem('vsph_auth_token','mock-token');localStorage.setItem('vsph_user_role','SALES');localStorage.setItem('vsph_user_name','Live Tester');});
  await page.route('**/api/**',route=>route.fulfill({status:404,json:{success:false,message:'Unmocked API route'},headers}));
  await page.route('**/api/dashboard/overview',route=>{
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    overviewRequests++;
    return route.fulfill({json:{success:true,data:sample},headers});
  });
  await page.goto('/v2/dashboard');
  const selector=page.getByRole('combobox',{name:'Performance metric'});
  await expect(selector).toHaveValue('calls');
  const initial=overviewRequests;
  await selector.selectOption('created');
  await expect(page.locator('.db-chart-body svg[role=img]')).toHaveAttribute('aria-label',/^Opportunities created over 7 days:/);
  await page.getByRole('button',{name:'90D',exact:true}).click();
  await expect(page.locator('.db-chart-body svg[role=img]')).toHaveAttribute('aria-label',/^Opportunities created over 90 days:/);
  expect(overviewRequests).toBe(initial);
  sample.access=dashboardAccess(module=>module==='TASKS',()=>false,()=>false);
  sample.pipeline=null;sample.opportunities=null;
  await page.getByRole('button',{name:'Refresh',exact:true}).click();
  await expect(selector).toHaveValue('completed');
  await expect(selector.locator('option')).toHaveCount(1);
  await expect(page.locator('.db-chart-body svg[role=img]')).toHaveAttribute('aria-label',/^Tasks completed over 90 days:/);
  sample.access=dashboardAccess(()=>false,()=>false,()=>false);
  sample.tasks=null;sample.activity=[];
  await page.getByRole('button',{name:'Refresh',exact:true}).click();
  await expect(selector).toHaveCount(0);
  await expect(page.locator('.db-chart-body')).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'Performance overview'})).toBeVisible();
});

test('live queue uses authorized priority ordering and disclosure without another overview request',async({page})=>{
  const sample={...makeDashboardFixture('bde','large-queue'),userName:'Live Tester',access:dashboardAccess(()=>true,()=>false,()=>false),target:null};
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,OPTIONS','access-control-allow-headers':'authorization,content-type'};
  let requests=0;
  await page.addInitScript(()=>{localStorage.setItem('vsph_auth_token','mock-token');localStorage.setItem('vsph_user_role','SALES');localStorage.setItem('vsph_user_name','Live Tester');});
  await page.route('**/api/**',route=>route.fulfill({status:404,json:{success:false,message:'Unmocked API route'},headers}));
  await page.route('**/api/dashboard/overview',route=>{
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    requests++;
    return route.fulfill({json:{success:true,data:sample},headers});
  });
  await page.goto('/v2/dashboard');
  const queue=page.locator('.db-work-panel');
  await expect(queue.locator('.db-task-row')).toHaveCount(5);
  const initial=requests;
  await page.getByRole('button',{name:/Overdue tasks/}).click();
  await expect(queue.locator('.db-task-row')).toHaveCount(2);
  await expect(queue.getByRole('button',{name:'Overdue',exact:true})).toBeFocused();
  await expect(queue.getByRole('checkbox').first()).toBeDisabled();
  await queue.getByRole('button',{name:'All',exact:true}).click();
  await queue.getByRole('button',{name:/Show more tasks/}).click();
  await expect(queue.locator('.db-task-row')).toHaveCount(10);
  expect(requests).toBe(initial);
});

test('live closing-soon preview uses exact server count and never requests an invented filtered cohort',async({page})=>{
  const sample={...makeDashboardFixture('bde','pipeline-deadlines'),userName:'Live Tester',access:dashboardAccess(()=>true,()=>false,()=>false),target:null};
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,OPTIONS','access-control-allow-headers':'authorization,content-type'};
  let requests=0;
  await page.addInitScript(()=>{localStorage.setItem('vsph_auth_token','mock-token');localStorage.setItem('vsph_user_role','SALES');localStorage.setItem('vsph_user_name','Live Tester');});
  await page.route('**/api/**',route=>route.fulfill({status:404,json:{success:false,message:'Unmocked API route'},headers}));
  await page.route('**/api/dashboard/overview',route=>{
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    requests++;
    return route.fulfill({json:{success:true,data:sample},headers});
  });
  await page.goto('/v2/dashboard');
  const deadlines=page.getByRole('button',{name:/Upcoming deadlines/}),upcoming=page.locator('.db-opportunities-panel');
  await expect(deadlines.locator('b')).toHaveText('7');
  const initial=requests;
  await deadlines.click();
  await expect(upcoming.locator('.db-opportunity-row')).toHaveCount(5);
  await page.locator('.db-pipeline-legend').getByRole('button',{name:/Unassigned 2/}).click();
  await expect(upcoming.locator('.db-opportunity-row')).toHaveCount(0);
  expect(requests).toBe(initial);
  sample.urgentCount=null;
  await page.getByRole('button',{name:'Refresh',exact:true}).click();
  await expect(deadlines).toContainText('5 in preview');
  sample.access=dashboardAccess(module=>module!=='OPPORTUNITIES',()=>false,()=>false);
  sample.opportunities=null;sample.pipeline=null;sample.urgentCount=null;
  await page.getByRole('button',{name:'Refresh',exact:true}).click();
  await expect(deadlines).toHaveCount(0);
  await expect(upcoming.getByRole('button')).toHaveCount(0);
});

import { test, expect } from '@playwright/test';

test('real shell, all panels, date range, pipeline and task actions',async({page})=>{
  const backendRequests=[];
  page.on('request',r=>{if(r.url().includes('/api/'))backendRequests.push(r.url())});
  await page.goto('/dev/dashboard-preview');
  await expect(page.getByRole('heading',{name:'Welcome back, Arjun'})).toBeVisible();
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
  await page.getByRole('checkbox',{name:'Complete task: Follow up on discovery call'}).click();
  await expect(page.getByText('No overdue tasks — you’re caught up.')).toBeVisible();
  await page.getByRole('button',{name:'Completed',exact:true}).click();
  await expect(page.locator('.db-task-list').getByText('Follow up on discovery call',{exact:true})).toBeVisible();
  expect(backendRequests).toEqual([]);
  expect(await page.evaluate(()=>localStorage.getItem('vsph_auth_token'))).toBeNull();
});
for(const width of [1920,1440,768,390])test('responsive '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/dev/dashboard-preview');
  await expect(page.getByRole('heading',{name:'Welcome back, Arjun'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect(await page.locator('.db-shell-main').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await expect(page.locator('.db-root')).toBeVisible();
});
test('scenario states and role',async({page})=>{
  await page.goto('/dev/dashboard-preview?role=admin');
  await expect(page.getByRole('heading',{name:'Welcome back, Maya'})).toBeVisible();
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

for(const reducedMotion of ['no-preference','reduce'])test('task motion, selection and focus ('+reducedMotion+')',async({page})=>{
  await page.emulateMedia({reducedMotion});
  await page.goto('/dev/dashboard-preview');
  const row=page.locator('.db-task-row').filter({hasText:'Follow up on discovery call'});
  const check=row.getByRole('checkbox',{name:'Complete task: Follow up on discovery call'});
  await check.focus();
  await page.keyboard.press('Space');
  await expect(check).toBeChecked();
  await expect(check).toBeFocused();
  await expect(row).toHaveAttribute('data-completed','true');
  await expect(row.locator('strong')).toHaveCSS('text-decoration-line','line-through');
  await expect(row.locator('path')).toHaveCSS('stroke-dashoffset','0px');
  await expect(row.getByText('Completed',{exact:true})).toBeVisible();
  await check.click();
  await expect(check).not.toBeChecked();
  await expect(row).toHaveAttribute('data-completed','false');
  await page.getByRole('button',{name:'Overdue',exact:true}).click();
  await check.click();
  await expect(page.getByRole('button',{name:'Overdue',exact:true})).toBeFocused();
  await expect(page.getByText('No overdue tasks — you’re caught up.')).toBeVisible();
  if(reducedMotion==='reduce')await expect(page.locator('.db-period .db-selection-indicator')).toHaveCSS('transition-duration','0s');
});
test('chart readout remains dismissible and targets do not overlap',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/dev/dashboard-preview');
  await page.getByRole('button',{name:'30D',exact:true}).click();
  const targets=page.locator('.db-chart-target');
  const boxes=await targets.evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {left:r.left,right:r.right};}));
  for(let i=1;i<boxes.length;i++)expect(boxes[i].left).toBeGreaterThanOrEqual(boxes[i-1].right-1);
  await targets.first().focus();
  await expect(page.locator('.db-chart-tooltip')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.db-chart-tooltip')).toHaveCount(0);
  await page.getByRole('button',{name:'Next chart date'}).click();
  await expect(page.locator('.db-chart-tooltip')).toBeVisible();
  await page.getByRole('button',{name:'Clear chart selection'}).click();
  await expect(page.locator('.db-chart-tooltip')).toHaveCount(0);
});

test('compact KPI trends, exact values, progress, undo and timeline',async({page})=>{
  await page.goto('/dev/dashboard-preview');
  await expect(page.locator('.db-sparkline')).toHaveCount(4);
  await expect(page.locator('.db-kpi-value').first()).toHaveText('145');
  const path=await page.locator('.db-sparkline path').first().getAttribute('d');
  await page.getByRole('button',{name:'30D',exact:true}).click();
  await expect(page.locator('.db-sparkline path').first()).not.toHaveAttribute('d',path);
  await page.getByRole('button',{name:'7D',exact:true}).click();
  await expect(page.locator('.db-kpi-value').first()).toHaveText('145');
  const check=page.getByRole('checkbox',{name:'Complete task: Follow up on discovery call'});
  await check.click();
  await expect(page.getByRole('progressbar',{name:'Work queue completion'})).toHaveAttribute('value','1');
  await expect(page.locator('.db-timeline time').first()).toHaveAttribute('datetime',/^2026-11-30T/);
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(check).not.toBeChecked();
  await expect(page.getByRole('progressbar',{name:'Work queue completion'})).toHaveAttribute('value','0');
  await expect(page.getByRole('columnheader',{name:'Close date'})).toBeVisible();
});

test('range switching resets pinned chart selection without remounting the chart',async({page})=>{
  await page.goto('/dev/dashboard-preview');
  await page.getByRole('button',{name:'Next chart date'}).click();
  await expect(page.locator('.db-chart-tooltip')).toBeVisible();
  await page.getByRole('button',{name:'30D',exact:true}).click();
  await page.getByRole('button',{name:'7D',exact:true}).click();
  await expect(page.locator('.db-chart-tooltip')).toHaveCount(0);
});

test('welcome header uses preview identity and preserves period and refresh controls',async({page})=>{
  await page.goto('/dev/dashboard-preview');
  const header=page.locator('.db-header');
  await expect(header.getByText('Business development',{exact:true})).toBeVisible();
  await expect(header.getByRole('heading',{level:1,name:'Welcome back, Arjun'})).toBeVisible();
  await expect(header.getByText('Here’s what needs your attention today.',{exact:true})).toBeVisible();
  await expect(header.getByText(/Sales dashboard|Personal scope|Organization scope|Live/)).toHaveCount(0);
  await expect(header.getByRole('button',{name:'7D',exact:true})).toHaveAttribute('aria-pressed','true');
  await header.getByRole('button',{name:'30D',exact:true}).click();
  await expect(header.getByRole('button',{name:'30D',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.getByText('Calls logged · 30 days ending 30 November 2026',{exact:true})).toBeVisible();
  await header.getByRole('button',{name:'Refresh',exact:true}).click();
  await expect(header.getByRole('status')).toContainText('Last refreshed');
  await page.goto('/dev/dashboard-preview?role=admin');
  await expect(header.getByText('Organization overview',{exact:true})).toBeVisible();
  await expect(header.getByRole('heading',{level:1,name:'Welcome back, Maya'})).toBeVisible();
  await expect(header.getByText('Here’s what needs your team’s attention today.',{exact:true})).toBeVisible();
});

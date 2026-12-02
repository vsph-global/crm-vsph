import { test, expect } from '@playwright/test';

test('real shell, all panels, date range, pipeline and task actions',async({page})=>{
  const backendRequests=[];
  page.on('request',r=>{if(r.url().includes('/api/'))backendRequests.push(r.url())});
  await page.goto('/dev/dashboard-preview');
  await expect(page.getByRole('heading',{name:'Welcome back, Arjun'})).toBeVisible();
  await expect(page.getByRole('navigation',{name:'Navigation'})).toBeVisible();
  await expect(page.locator('.db-kpi')).toHaveCount(4);
  for(const name of ['Performance overview','Opportunity pipeline',"Current work queue",'Needs attention','Upcoming opportunities','Recent activity'])await expect(page.getByRole('heading',{name})).toBeVisible();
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
  await expect(page.getByRole('button',{name:'7D',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'30D',exact:true}).click();
  await expect(page.getByRole('button',{name:'30D',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.getByText('Calls logged · 30 days ending 30 November 2026',{exact:true})).toBeVisible();
  await header.getByRole('button',{name:'Refresh',exact:true}).click();
  await expect(header.getByRole('status')).toContainText('Last refreshed');
  await page.goto('/dev/dashboard-preview?role=admin');
  await expect(header.getByText('Organization overview',{exact:true})).toBeVisible();
  await expect(header.getByRole('heading',{level:1,name:'Welcome back, Maya'})).toBeVisible();
  await expect(header.getByText('Here’s what needs your team’s attention today.',{exact:true})).toBeVisible();
});

test('custom period, daily target, and snapshot independence',async({page})=>{
  await page.goto('/dev/dashboard-preview');
  await expect(page.getByText('Applies to KPIs and performance overview',{exact:true})).toBeVisible();
  const open=await page.locator('.db-donut-center strong').textContent();
  await page.getByRole('button',{name:'Custom',exact:true}).click();
  await page.getByLabel('Start date').fill('2026-11-16');
  await page.getByLabel('End date').fill('2026-11-29');
  await page.getByRole('button',{name:'Apply range'}).click();
  await expect(page.getByText('Calls logged · 14 days ending 29 November 2026',{exact:true})).toBeVisible();
  await expect(page.locator('.db-donut-center strong')).toHaveText(open);
  await page.getByRole('button',{name:'Set daily target'}).click();
  await page.getByLabel('Calls per day').fill('25');
  await page.getByRole('button',{name:'Save target'}).click();
  await expect(page.getByRole('progressbar',{name:'Daily call target progress'})).toHaveAttribute('max','25');
});
test('drill-downs and quick actions stay inside synthetic preview',async({page})=>{
  const requests=[];page.on('request',request=>{if(request.url().includes('/api/'))requests.push(request.url());});
  await page.goto('/dev/dashboard-preview');
  await page.getByRole('button',{name:'Calls logged',exact:true}).click();
  await expect(page.getByRole('heading',{name:'145 in selected period'})).toBeVisible();
  await page.getByRole('link',{name:'Return to dashboard'}).click();
  await page.getByRole('button',{name:'Follow up on discovery call',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Follow up on discovery call'})).toBeVisible();
  await page.getByRole('link',{name:'Return to dashboard'}).click();
  await page.getByText('Quick actions',{exact:true}).click();
  await page.getByRole('button',{name:'Create task',exact:true}).click();
  await page.getByLabel('Subject').fill('Preview follow-up');
  await page.getByRole('button',{name:'Save preview record'}).click();
  await expect(page.getByRole('status').filter({hasText:'Preview record saved.'})).toBeVisible();
  await page.getByRole('link',{name:'Return to dashboard'}).click();
  await page.getByRole('button',{name:/Show more tasks/}).click();
  await expect(page.getByRole('button',{name:'Preview follow-up',exact:true})).toBeVisible();
  expect(requests).toEqual([]);
});
test('restricted and view-only permissions hide unauthorized actions',async({page})=>{
  await page.goto('/dev/dashboard-preview?scenario=restricted');
  await expect(page.getByText('Quick actions',{exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Pitches completed',exact:true})).toHaveCount(0);
  await expect(page.getByText('Opportunity created',{exact:true})).toHaveCount(0);
  await page.goto('/dev/dashboard-preview?scenario=read-only');
  await expect(page.getByText('Quick actions',{exact:true})).toHaveCount(0);
  await expect(page.getByRole('checkbox',{name:'Complete task: Follow up on discovery call'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Follow up on discovery call',exact:true})).toBeVisible();
});

test('local quick actions update call and opportunity metrics',async({page})=>{
  await page.goto('/dev/dashboard-preview');
  await page.getByText('Quick actions',{exact:true}).click();
  await page.getByRole('button',{name:'Add contact',exact:true}).click();
  await page.getByLabel('First name').fill('Preview');
  await page.getByLabel('Last name').fill('Contact');
  await page.getByRole('button',{name:'Save preview record'}).click();
  await expect(page.getByRole('heading',{name:'Preview Contact'})).toBeVisible();
  await page.getByRole('link',{name:'Return to dashboard'}).click();
  await page.getByText('Quick actions',{exact:true}).click();
  await page.getByRole('button',{name:'Log a call',exact:true}).click();
  await page.getByLabel('Contact',{exact:true}).selectOption({label:'Preview Contact'});
  await page.getByLabel('Subject').fill('Preview call');
  await page.getByRole('button',{name:'Save preview record'}).click();
  await page.getByRole('link',{name:'Return to dashboard'}).click();
  await expect(page.locator('.db-kpi-value').first()).toHaveText('146');
  await page.getByText('Quick actions',{exact:true}).click();
  await page.getByRole('button',{name:'New opportunity',exact:true}).click();
  await page.getByLabel('Opportunity name').fill('Preview opportunity');
  await page.getByLabel('Close date').fill('2026-12-03');
  await page.getByRole('button',{name:'Save preview record'}).click();
  await page.getByRole('link',{name:'Return to dashboard'}).click();
  await expect(page.locator('.db-kpi-value').nth(3)).toHaveText('13');
  await expect(page.getByRole('button',{name:'Preview opportunity',exact:true})).toBeVisible();
});


test('flat dashboard canvas, panels and populated metrics', async ({page}) => {
  await page.goto('/dev/dashboard-preview?role=admin');
  await expect(page.locator('.db-kpi')).toHaveCount(4);
  await expect(page.locator('.crm-flat-canvas')).toHaveCSS('background-color', 'rgb(248, 250, 252)');
  for (const panel of await page.locator('.db-root .db-panel').all()) {
    await expect(panel).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(panel).toHaveCSS('border-radius', '0px');
    await expect(panel).toHaveCSS('box-shadow', 'none');
  }
  await expect(page.locator('.db-kpi-value').first()).not.toHaveText('0');
  await expect(page.locator('.db-opportunity-table tbody tr').first()).toBeVisible();
});

// CRM-046: flat workspace verification at the narrowest approved viewport.
for (const width of [360, 768, 1440, 1920]) test('flat admin dashboard geometry and keyboard focus '+width, async ({page}) => {
  await page.setViewportSize({width,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/dev/dashboard-preview?role=admin');
  await expect(page.getByRole('heading',{name:'Welcome back, Maya'})).toBeVisible();
  const root=page.locator('.db-root');
  await expect(root.locator('.db-kpi')).toHaveCount(4);
  expect(await root.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  expect(await page.locator('.db-shell-main').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  const period=page.getByRole('button',{name:'30D',exact:true});
  await period.focus();
  await expect(period).toBeFocused();
  await expect(period).toHaveCSS('outline-style','solid');
  await page.keyboard.press('Enter');
  await expect(period).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.db-period .db-selection-indicator')).toHaveCSS('transition-duration','0s');
  await expect(page.locator('.db-opportunity-table')).toBeVisible();
});

test('performance explorer switches every authorized metric, reconciles totals and clears prior selection',async({page})=>{
  await page.goto('/dev/dashboard-preview?role=admin');
  const selector=page.getByRole('combobox',{name:'Performance metric'});
  await expect(selector).toHaveValue('calls');
  const snapshot=await page.locator('.db-donut-center strong').textContent();
  const labels={calls:'Calls logged',pitches:'Pitches completed',completed:'Tasks completed',created:'Opportunities created'};
  for(const [index,key] of Object.keys(labels).entries()){
    await page.getByRole('button',{name:'Next chart date'}).click();
    await expect(page.locator('.db-chart-tooltip')).toBeVisible();
    await selector.selectOption(key);
    if(key!=='calls')await expect(page.locator('.db-chart-tooltip')).toHaveCount(0);
    const kpi=page.locator('.db-kpi-value').nth(index);
    const total=(await kpi.textContent()).replaceAll(',','');
    await expect(page.locator('.db-chart-body svg[role=img]')).toHaveAttribute('aria-label',new RegExp('^'+labels[key]+' over 7 days: '+total+' current,'));
    await expect(page.locator('.db-chart-footer > span').first().locator('b')).toHaveText(await kpi.textContent());
    await page.getByRole('button',{name:'Next chart date'}).click();
    await expect(page.locator('.db-chart-tooltip')).toContainText(labels[key]);
    if(index===0)await page.getByRole('button',{name:'Clear chart selection'}).click();
  }
  await page.getByRole('button',{name:'30D',exact:true}).click();
  await expect(selector).toHaveValue('created');
  await expect(page.locator('.db-chart-tooltip')).toHaveCount(0);
  await expect(page.getByText('Opportunities created · 30 days ending 30 November 2026',{exact:true})).toBeVisible();
  await page.locator('.db-chart-footer summary').click();
  await expect(page.getByRole('table',{name:'Opportunities created chart data'})).toBeVisible();
  await expect(page.locator('.db-donut-center strong')).toHaveText(snapshot);
  await page.getByRole('button',{name:'Custom',exact:true}).click();
  await page.getByLabel('Start date').fill('2026-11-16');
  await page.getByLabel('End date').fill('2026-11-29');
  await page.getByRole('button',{name:'Apply range'}).click();
  await expect(page.getByText('Opportunities created · 14 days ending 29 November 2026',{exact:true})).toBeVisible();
  await expect(page.locator('.db-chart-footer > span').first().locator('b')).toHaveText(await page.locator('.db-kpi-value').nth(3).textContent());
  await expect(page.locator('.db-donut-center strong')).toHaveText(snapshot);
});
test('performance explorer respects restricted and empty preview scenarios',async({page})=>{
  await page.goto('/dev/dashboard-preview?scenario=restricted');
  const selector=page.getByRole('combobox',{name:'Performance metric'});
  await expect(selector.locator('option')).toHaveCount(1);
  await expect(selector).toHaveValue('calls');
  await page.goto('/dev/dashboard-preview?scenario=empty');
  await selector.selectOption('completed');
  await expect(page.locator('.db-chart-body svg[role=img]')).toHaveAttribute('aria-label','Tasks completed over 7 days: 0 current, 0 previous');
  await expect(page.locator('.db-chart-footer > span').first().locator('b')).toHaveText('0');
});
for(const width of [360,768,1440,1920])test('performance explorer remains usable at '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/dev/dashboard-preview');
  const selector=page.getByRole('combobox',{name:'Performance metric'});
  await selector.focus();
  await expect(selector).toBeFocused();
  await expect(selector).toHaveCSS('outline-style','solid');
  await page.keyboard.press('ArrowDown');
  await expect(selector).toHaveValue('pitches');
  expect(await page.locator('.db-root').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('action-first attention, stable queue ordering and progressive disclosure',async({page})=>{
  await page.goto('/dev/dashboard-preview?role=admin&scenario=large-queue');
  const attention=page.locator('.db-attention-panel');
  const queue=page.locator('.db-work-panel');
  await expect(attention.getByRole('heading',{name:'Needs attention'})).toBeVisible();
  expect(await attention.evaluate(el=>el.getBoundingClientRect().top)).toBeLessThan(await page.locator('.db-report-toolbar').evaluate(el=>el.getBoundingClientRect().top));
  await expect(page.getByRole('heading',{name:'Needs attention'})).toHaveCount(1);
  await expect(queue.locator('.db-task-row')).toHaveCount(5);
  await expect(queue.locator('.db-task-row').first()).toContainText('Follow up on discovery call');
  await expect(queue.getByText('Showing 5 of 12 tasks',{exact:true})).toBeVisible();
  const more=queue.getByRole('button',{name:/Show more tasks/});
  await more.click();
  await expect(queue.locator('.db-task-row')).toHaveCount(10);
  await expect(more).toBeFocused();
  await more.click();
  await expect(queue.locator('.db-task-row')).toHaveCount(12);
  await expect(queue.getByRole('button',{name:'Show fewer tasks'})).toBeFocused();
  await queue.getByRole('button',{name:'Show fewer tasks'}).click();
  await expect(queue.locator('.db-task-row')).toHaveCount(5);
  await attention.getByRole('button',{name:/Overdue tasks/}).focus();
  await page.keyboard.press('Enter');
  await expect(queue.getByRole('button',{name:'Overdue',exact:true})).toBeFocused();
  await expect(queue.getByRole('button',{name:'Overdue',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(queue.locator('.db-task-row')).toHaveCount(2);
  await attention.getByRole('button',{name:/High-priority tasks/}).click();
  await expect(queue.locator('.db-task-row')).toHaveCount(5);
  await expect(queue.getByText('Showing 5 of 5 tasks',{exact:true})).toBeVisible();
  const count=await attention.getByRole('button',{name:/High-priority tasks/}).locator('b').textContent();
  await page.getByRole('button',{name:'30D',exact:true}).click();
  await expect(attention.getByRole('button',{name:/High-priority tasks/}).locator('b')).toHaveText(count);
  await queue.getByRole('button',{name:'Open Tasks',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Tasks',level:1})).toBeVisible();
  await page.getByRole('link',{name:'Return to dashboard'}).click();
  await expect(queue.getByRole('button',{name:'Open Tasks',exact:true})).toBeFocused();
});
test('completion that leaves the visible queue preserves focus and can be undone',async({page})=>{
  await page.goto('/dev/dashboard-preview?scenario=large-queue');
  const queue=page.locator('.db-work-panel');
  const check=queue.getByRole('checkbox',{name:'Complete task: Follow up on discovery call'});
  await check.focus();
  await page.keyboard.press('Space');
  await expect(queue.getByRole('button',{name:'All',exact:true})).toBeFocused();
  await expect(check).toHaveCount(0);
  await queue.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(check).not.toBeChecked();
  await expect(queue.locator('.db-task-row').first()).toContainText('Follow up on discovery call');
});
test('current work honors empty, restricted and read-only access',async({page})=>{
  await page.goto('/dev/dashboard-preview?scenario=restricted');
  await expect(page.locator('.db-attention-panel').getByRole('button')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Open Tasks',exact:true})).toHaveCount(0);
  await page.goto('/dev/dashboard-preview?scenario=read-only');
  await expect(page.getByRole('button',{name:/Overdue tasks/})).toBeVisible();
  await expect(page.getByRole('checkbox',{name:'Complete task: Follow up on discovery call'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Open Tasks',exact:true})).toBeVisible();
  await page.goto('/dev/dashboard-preview?scenario=empty');
  await expect(page.locator('.db-work-panel').getByText('No tasks scheduled.')).toBeVisible();
  await expect(page.getByRole('button',{name:/Show more tasks/})).toHaveCount(0);
});
for(const width of [360,768,1440,1920])test('current work strip and queue fit at '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/dev/dashboard-preview?scenario=large-queue');
  await expect(page.locator('.db-attention-panel')).toBeVisible();
  await expect(page.locator('.db-work-panel .db-task-row')).toHaveCount(5);
  for(const selector of ['.db-root','.db-attention-panel','.db-work-panel'])expect(await page.locator(selector).evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('pipeline totals, deadline count and limited preview remain truthful when filters compose',async({page})=>{
  await page.goto('/dev/dashboard-preview?scenario=pipeline-deadlines');
  const pipeline=page.locator('.db-pipeline-body'),upcoming=page.locator('.db-opportunities-panel');
  const deadlines=page.getByRole('button',{name:/Upcoming deadlines/});
  await expect(pipeline.locator('.db-pipeline-total')).toContainText('26');
  await expect(deadlines.locator('b')).toHaveText('7');
  await expect(upcoming.locator('.db-opportunity-row')).toHaveCount(5);
  await expect(upcoming.getByText('Showing 5 of 5 preview records',{exact:true})).toBeVisible();
  await expect(upcoming.getByText('Closing soon',{exact:true})).toHaveCount(5);
  await deadlines.focus();
  await page.keyboard.press('Enter');
  await expect(upcoming.getByRole('heading',{name:'Upcoming opportunities'})).toBeFocused();
  await expect(upcoming.getByRole('button',{name:'Closing soon only'})).toHaveAttribute('aria-pressed','true');
  await expect(upcoming.locator('.db-opportunity-row')).toHaveCount(5);
  await pipeline.getByRole('button',{name:/Unassigned 2/}).click();
  await expect(upcoming.getByText('No matching records in the upcoming preview.')).toBeVisible();
  await expect(deadlines.locator('b')).toHaveText('7');
  await expect(pipeline.locator('.db-pipeline-total')).toContainText('26');
  await pipeline.getByRole('button',{name:/Pitch done 12/}).click();
  await expect(upcoming.locator('.db-opportunity-row')).toHaveCount(2);
  await page.getByRole('button',{name:'90D',exact:true}).click();
  await expect(upcoming.locator('.db-opportunity-row')).toHaveCount(2);
  await expect(deadlines.locator('b')).toHaveText('7');
  await upcoming.getByRole('button',{name:'Clear filter',exact:true}).click();
  await expect(upcoming.getByRole('button',{name:'Closing soon only'})).toHaveAttribute('aria-pressed','false');
  await expect(upcoming.locator('.db-opportunity-row')).toHaveCount(5);
  await expect(upcoming.getByRole('columnheader')).toHaveCount(4);
  await upcoming.getByRole('button',{name:'Open Opportunities',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Opportunities',level:1})).toBeVisible();
  await page.getByRole('link',{name:'Return to dashboard'}).click();
  await expect(upcoming.getByRole('button',{name:'Open Opportunities',exact:true})).toBeFocused();
});
test('deadline filtering distinguishes empty from restricted and normal preview',async({page})=>{
  await page.goto('/dev/dashboard-preview');
  const upcoming=page.locator('.db-opportunities-panel');
  await expect(upcoming.locator('.db-opportunity-row')).toHaveCount(3);
  await upcoming.getByRole('button',{name:'Closing soon only'}).click();
  await expect(upcoming.locator('.db-opportunity-row')).toHaveCount(1);
  await upcoming.getByRole('button',{name:'Clear filter',exact:true}).click();
  await expect(upcoming.locator('.db-opportunity-row')).toHaveCount(3);
  await page.goto('/dev/dashboard-preview?scenario=empty');
  await expect(page.getByRole('button',{name:/Upcoming deadlines/}).locator('b')).toHaveText('0');
  await expect(upcoming.getByText('No upcoming opportunities in this preview.')).toBeVisible();
  await page.goto('/dev/dashboard-preview?scenario=restricted');
  await expect(page.getByRole('button',{name:/Upcoming deadlines/})).toHaveCount(0);
  await expect(upcoming.getByRole('button')).toHaveCount(0);
  await expect(page.locator('.db-pipeline-total')).toHaveCount(0);
});
for(const width of [360,768,1440,1920])test('pipeline deadline controls fit at '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/dev/dashboard-preview?scenario=pipeline-deadlines');
  await page.getByRole('button',{name:/Upcoming deadlines/}).click();
  await expect(page.locator('.db-opportunities-panel h2')).toBeFocused();
  for(const selector of ['.db-root','.db-opportunities-panel','.db-pipeline-body'])expect(await page.locator(selector).evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

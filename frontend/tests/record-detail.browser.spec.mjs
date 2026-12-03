import {test,expect} from "@playwright/test";
const modules=[
 {entity:"opportunity",plural:"opportunities",name:"Enterprise partnership",failure:"Unable to load opportunity."},
 {entity:"project",plural:"projects",name:"Atlas",failure:"Project not found or unavailable."},
 {entity:"campaign",plural:"campaigns",name:"Enterprise outreach",failure:"Campaign unavailable or not found."},
];
const longName="SyntheticRecordDetailLongMarker"+"UnbrokenName".repeat(16);
const widths=[360,768,1440,1920];
async function openRecord(page,module,state,readonly=false){
 await page.goto("/dev/"+module.plural+"-preview?clean=1&recordState="+state+(readonly?"&readonly=1":"")+(module.entity==="campaign"?"":"&"+module.entity+"_id=preview-"+module.entity+"-1"));
 if(module.entity==="campaign")await page.getByRole("button",{name:module.name,exact:true}).click();
 return page.locator(".crm-record-workspace");
}
async function assertFits(page,workspace){
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 expect(await workspace.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();
 const main=page.locator("main");expect(await main.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();
}
for(const module of modules){
 for(const width of widths)test(module.entity+" long record, single scroll and visual evidence at "+width,async({page},testInfo)=>{
  await page.setViewportSize({width,height:width===360?560:900});
  await page.emulateMedia({reducedMotion:"reduce"});
  const workspace=await openRecord(page,module,"long");
  const heading=workspace.getByRole("heading",{name:longName,exact:true});await expect(heading).toBeVisible();
  await expect(workspace).toHaveCSS("background-color","rgb(248, 250, 252)");
  await assertFits(page,workspace);
  const main=page.locator("main");await expect(main).toHaveCSS("overflow-y","auto");await expect(main).toHaveCSS("overscroll-behavior-y","contain");
  expect(await workspace.evaluate(el=>Array.from(el.querySelectorAll("*")).filter(n=>["auto","scroll"].includes(getComputedStyle(n).overflowY)&&n.scrollHeight>n.clientHeight+2).length)).toBe(0);
  const header=page.locator("header").first();const before=await header.boundingBox();
  await page.screenshot({path:testInfo.outputPath("record-"+module.entity+"-"+width+".png"),animations:"disabled"});
  if(width===360){
   expect(await main.evaluate(el=>el.scrollHeight>el.clientHeight)).toBeTruthy();
   await main.evaluate(el=>{el.scrollTop=el.scrollHeight;});
   expect(await main.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
   expect((await header.boundingBox()).y).toBe(before.y);
   expect(await page.evaluate(()=>window.scrollY)).toBe(0);
  }
  const details=workspace.getByRole("button",{name:"Details",exact:true});
  await page.keyboard.press("Tab");await details.focus();await expect(details).toBeFocused();
  await expect(details).toHaveCSS("outline-style","solid");
  await expect(details).toHaveCSS("transition-duration","0s");
  if(module.entity==="campaign"){
   await page.keyboard.press("ArrowRight");await expect(workspace.getByRole("list",{name:"Campaign contacts"})).toBeVisible();await assertFits(page,workspace);
   await page.keyboard.press("ArrowRight");await expect(workspace.getByRole("list",{name:"Campaign opportunities"})).toBeVisible();await assertFits(page,workspace);
   await page.keyboard.press("Home");
  }
  await workspace.getByRole("button",{name:"Back to "+module.plural}).click();
  await expect(page.getByRole("button",{name:module.name,exact:true})).toBeVisible();
 });
 test(module.entity+" minimal record and restricted role",async({page},testInfo)=>{
  await page.setViewportSize({width:360,height:900});
  let workspace=await openRecord(page,module,"minimal");
  await expect(workspace.getByRole("heading",{name:module.name,exact:true})).toBeVisible();
  const highlights=workspace.locator(".crm-record-highlights");
  expect(await highlights.getByText("Not set",{exact:true}).count()).toBeGreaterThanOrEqual(module.entity==="campaign"?2:4);
  if(module.entity==="campaign")await expect(highlights.getByText("0",{exact:true})).toHaveCount(2);
  if(module.entity==="opportunity")await expect(highlights.getByText("Not linked",{exact:true})).toBeVisible();
  await assertFits(page,workspace);
  await page.screenshot({path:testInfo.outputPath("record-"+module.entity+"-minimal.png"),animations:"disabled"});
  workspace=await openRecord(page,module,"minimal",true);
  await expect(workspace.getByRole("heading",{name:module.name,exact:true})).toBeVisible();
  await expect(workspace.locator(".crm-record-actions button")).toHaveCount(0);
  await expect(workspace.getByRole("button",{name:"Activity",exact:true})).toHaveCount(0);
  if(module.entity==="campaign")await expect(workspace.locator(".crm-record-highlights").getByText("Restricted",{exact:true})).toHaveCount(2);
  if(module.entity==="opportunity")await expect(workspace.getByRole("link")).toHaveCount(0);
  await assertFits(page,workspace);
 });
 test(module.entity+" failed detail can recover without a stale record",async({page})=>{
  const workspace=await openRecord(page,module,"error");
  await expect(workspace.getByText(module.failure,{exact:true})).toBeVisible();
  await expect(workspace.locator("h1")).toHaveCount(0);
  if(module.entity==="opportunity")await workspace.getByRole("button",{name:"Retry",exact:true}).click();
  else{
   await workspace.getByRole("button",{name:"Back to "+module.plural}).click();
   await page.getByRole("button",{name:module.name,exact:true}).click();
  }
  await expect(workspace.getByRole("heading",{name:module.name,exact:true})).toBeVisible();
  await expect(workspace.getByRole("button",{name:"Details",exact:true})).toHaveAttribute("aria-pressed","true");
 });
 test(module.entity+" loading skeleton releases to the correct record",async({page})=>{
  const workspace=await openRecord(page,module,"loading");
  await expect(workspace.locator('[aria-busy="true"]')).toBeVisible();
  await expect(workspace.locator("h1")).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-record-detail-held","true");
  await page.evaluate(()=>window.dispatchEvent(new Event("record-detail-preview-release")));
  await expect(workspace.getByRole("heading",{name:module.name,exact:true})).toBeVisible();
  await expect(workspace.locator('[aria-busy="true"]')).toHaveCount(0);
 });
}


// The actions menu must remain reachable when its trigger is alone on a wrapped row.
for(const module of modules){
 const label=module.entity[0].toUpperCase()+module.entity.slice(1);
 const nextName={opportunity:"Annual service contract",project:"Meridian",campaign:"AMC"}[module.entity];
 for(const width of [360,768,1440])test(module.entity+" action menu stays within viewport at "+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  const workspace=await openRecord(page,module,"minimal");
  await expect(workspace.getByRole("heading",{name:module.name,exact:true})).toBeVisible();
  const trigger=workspace.getByRole("button",{name:label+" actions",exact:true});
  await trigger.click();
  const remove=workspace.getByRole("button",{name:"Delete "+label,exact:true});
  await expect(remove).toBeFocused();
  const bounds=await remove.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x+bounds.width).toBeLessThanOrEqual(width+1);
  expect(await remove.evaluate(el=>{
    const rect=el.getBoundingClientRect();
    const hit=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
    return el.contains(hit);
  })).toBeTruthy();
  await page.keyboard.press("Escape");
  await expect(remove).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await assertFits(page,workspace);
 });
 test(module.entity+" delayed deletion receipt cannot close a subsequently opened record",async({page})=>{
  const workspace=await openRecord(page,module,"delete-receipt");
  await expect(workspace.getByRole("heading",{name:module.name,exact:true})).toBeVisible();
  await workspace.getByRole("button",{name:label+" actions",exact:true}).click();
  page.once("dialog",dialog=>dialog.accept());
  await workspace.getByRole("button",{name:"Delete "+label,exact:true}).click();
  await expect(page.locator("html")).toHaveAttribute("data-record-detail-held","true");
  await workspace.getByRole("button",{name:"Back to "+module.plural}).click();
  await page.getByRole("button",{name:nextName,exact:true}).click();
  await expect(workspace.getByRole("heading",{name:nextName,exact:true})).toBeVisible();
  await page.evaluate(()=>window.dispatchEvent(new Event("record-detail-preview-release")));
  await expect(page.getByText(label+" deleted",{exact:true})).toBeVisible();
  await expect(workspace.getByRole("heading",{name:nextName,exact:true})).toBeVisible();
  await expect(workspace.getByRole("button",{name:"Details",exact:true})).toHaveAttribute("aria-pressed","true");
  await workspace.getByRole("button",{name:"Back to "+module.plural}).click();
  await expect(page.getByRole("button",{name:module.name,exact:true})).toHaveCount(0);
 });
}

test("malformed campaign collections display unavailable instead of crashing",async({page})=>{
 const workspace=await openRecord(page,modules[2],"malformed-relations");
 await expect(workspace.getByRole("heading",{name:"Enterprise outreach",exact:true})).toBeVisible();
 await workspace.getByRole("button",{name:"Contacts (2)",exact:true}).click();
 await expect(workspace.getByText("Contacts unavailable.",{exact:true})).toBeVisible();
 await workspace.getByRole("button",{name:"Opportunities (3)",exact:true}).click();
 await expect(workspace.getByText("Opportunities unavailable.",{exact:true})).toBeVisible();
 await workspace.getByRole("button",{name:"Details",exact:true}).click();
 await expect(workspace.getByRole("button",{name:"Campaign information",exact:true})).toBeVisible();
});

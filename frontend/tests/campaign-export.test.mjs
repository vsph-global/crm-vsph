import test from "node:test";
import assert from "node:assert/strict";
import {crc32} from "node:zlib";
import {buildCampaignExcel} from "../src/components/contact/contactExcel.js";
import {safeSpreadsheetValue} from "../src/components/contact/contactListUtils.js";
function unpackContactExcel(bytes){
  const zip=Buffer.from(bytes),end=zip.length-22;
  assert.equal(zip.readUInt32LE(end),0x06054b50);
  const count=zip.readUInt16LE(end+10),offset=zip.readUInt32LE(end+16);
  assert.equal(offset+zip.readUInt32LE(end+12),end);
  const entries=new Map();
  let cursor=offset;
  for(let i=0;i<count;i++){
    assert.equal(zip.readUInt32LE(cursor),0x02014b50);
    const size=zip.readUInt32LE(cursor+20),nameLength=zip.readUInt16LE(cursor+28),local=zip.readUInt32LE(cursor+42);
    const name=zip.subarray(cursor+46,cursor+46+nameLength).toString();
    assert.equal(zip.readUInt32LE(local),0x04034b50);
    assert.equal(zip.readUInt16LE(local+8),0);
    assert.equal(zip.readUInt32LE(local+18),size);
    assert.equal(zip.subarray(local+30,local+30+nameLength).toString(),name);
    const start=local+30+zip.readUInt16LE(local+26)+zip.readUInt16LE(local+28),data=zip.subarray(start,start+size);
    assert.equal(crc32(data),zip.readUInt32LE(cursor+16));
    assert.equal(crc32(data),zip.readUInt32LE(local+14));
    entries.set(name,data.toString("utf8"));
    cursor+=46+nameLength+zip.readUInt16LE(cursor+30)+zip.readUInt16LE(cursor+32);
  }
  assert.equal(cursor,end);
  return entries;
}



import {campaignExportColumns} from "../src/components/campaign/campaignListUtils.mjs";
test("Campaign XLSX has branded, permission-dependent columns and literal text",()=>{
 const row={campaign_name:'=HYPERLINK("bad")',user:{user_name:"A & B"},campaign_created_at:"2026-11-28T00:00:00Z",relationshipContext:{contacts:{status:"available",count:2},openOpportunities:{status:"available",count:1}}};
 const rows=[row,{campaign_name:"Excluded"}];
 const cols=campaignExportColumns({contacts:true,opportunities:true});
 const entries=unpackContactExcel(buildCampaignExcel(rows.slice(0,1),cols,{selected:true,now:new Date("2026-12-01T00:00:00Z")}));
 const sheet=entries.get("xl/worksheets/sheet1.xml");assert.ok(sheet.includes("VSPH | Campaigns"));assert.ok(sheet.includes("Selected campaigns | 1 campaign"));assert.ok(sheet.includes('dimension ref="A1:E5"'));assert.ok(sheet.includes('autoFilter ref="A4:E5"'));assert.ok(sheet.includes("Open opportunities"));assert.ok(sheet.includes('=HYPERLINK("bad")'));assert.ok(sheet.includes("A &amp; B"));assert.ok(!sheet.includes("<f>")&&!sheet.includes("<hyperlinks")&&!sheet.includes("Excluded"));
 assert.ok(entries.get("xl/styles.xml").includes("FF00255A"));
 const limited=unpackContactExcel(buildCampaignExcel(rows,campaignExportColumns(),{page:2})).get("xl/worksheets/sheet1.xml");
 assert.ok(limited.includes("Current page 2 | 2 campaigns"));assert.ok(limited.includes('dimension ref="A1:C6"'));assert.ok(!limited.includes("Open opportunities")&&!limited.includes("Contacts"));
 assert.throws(()=>buildCampaignExcel([],cols),/scope/);assert.throws(()=>buildCampaignExcel(Array(21).fill(row),cols),/scope/);
 assert.throws(()=>buildCampaignExcel(rows,[...cols,{label:"Other",value:()=>""}]),/scope/);assert.equal(safeSpreadsheetValue(row.campaign_name),"'"+row.campaign_name);
});

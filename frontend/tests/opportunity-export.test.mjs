import test from "node:test";
import assert from "node:assert/strict";
import {crc32} from "node:zlib";
import {buildOpportunityExcel} from "../src/components/contact/contactExcel.js";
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

import {opportunityExportColumns,opportunitiesForExport} from "../src/components/opportunity/opportunityListUtils.mjs";
test("Opportunities XLSX has correct branding, scope, exact text and safe literal cells",()=>{
 const rows=[{opportunity_id:"one",opportunity_name:"=HYPERLINK(\"bad\")",opportunity_stage:"FOLLOW_UP",opportunity_value:"9999999999999999.99",opportunity_currency:"INR",opportunity_close_date:"2026-12-01",opportunity_owner:{user_name:"A & B"},opportunity_account:{account_name:"Restricted company"},opportunity_contact:{contact_firstname:"Restricted contact"},opportunity_next_step:"\t=1+1"},{opportunity_id:"two",opportunity_name:"Other deal"}];
 const columns=opportunityExportColumns(),selected=opportunitiesForExport(rows,["one"]);
 const entries=unpackContactExcel(buildOpportunityExcel(selected,columns,{selected:true,now:new Date("2026-11-30T00:00:00Z")}));
 const sheet=entries.get("xl/worksheets/sheet1.xml");
 assert.match(entries.get("xl/workbook.xml"),/name="Opportunities"/);
 assert.match(sheet,/VSPH \| Opportunities/);assert.match(sheet,/Selected opportunities \| 1 opportunity/);
 assert.match(sheet,/dimension ref="A1:H5"/);assert.match(sheet,/autoFilter ref="A4:H5"/);
 assert.match(sheet,/mergeCell ref="A1:H1"/);assert.match(sheet,/ySplit="4"/);
 assert.match(sheet,/INR 9,999,999,999,999,999\.99/);assert.match(sheet,/A &amp; B/);assert.match(sheet,/=HYPERLINK\("bad"\)/);
 assert.doesNotMatch(sheet,/<f[ >]|<hyperlinks|Other deal|Restricted company|Restricted contact/);
 assert.match(entries.get("xl/styles.xml"),/FF00255A/);assert.match(entries.get("xl/styles.xml"),/FF0069C8/);
 const full=unpackContactExcel(buildOpportunityExcel(rows,opportunityExportColumns({canViewAccounts:true,canViewContacts:true}),{page:2})).get("xl/worksheets/sheet1.xml");
 assert.match(full,/Current page 2 \| 2 opportunities/);assert.match(full,/Restricted company/);assert.match(full,/Restricted contact/);
 assert.throws(()=>buildOpportunityExcel([],columns),/scope/);assert.throws(()=>buildOpportunityExcel(Array(21).fill(rows[0]),columns),/scope/);
 assert.equal(safeSpreadsheetValue(rows[0].opportunity_name),"'"+rows[0].opportunity_name);
 assert.equal(safeSpreadsheetValue(rows[0].opportunity_next_step),"'"+rows[0].opportunity_next_step);
});

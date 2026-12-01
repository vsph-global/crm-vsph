import test from "node:test";
import assert from "node:assert/strict";
import {crc32} from "node:zlib";
import {buildEmailHistoryExcel} from "../src/components/contact/contactExcel.js";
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




import {emailHistoryColumns} from "../src/components/campaign/emailHistoryUtils.mjs";
test("history workbook is branded, exact scope and literal text",()=>{
 const record={subject:"=1+1",sender_email:"sender@example.invalid",recipient_count:2,sent_count:1,failed_count:1,status:"FAILED",created_at:"2026-11-28T12:00:00Z"};
 const entries=unpackContactExcel(buildEmailHistoryExcel([record],emailHistoryColumns,{page:2}));const sheet=entries.get("xl/worksheets/sheet1.xml");
 assert.ok(sheet.includes("VSPH | Email history"));assert.ok(sheet.includes("Current page 2 | 1 email"));assert.ok(sheet.includes('dimension ref="A1:I5"'));assert.ok(sheet.includes("=1+1"));assert.ok(!sheet.includes("<f>"));assert.equal(safeSpreadsheetValue(record.subject),"'=1+1");
 assert.throws(()=>buildEmailHistoryExcel(Array(21).fill(record),emailHistoryColumns),/scope/);
});

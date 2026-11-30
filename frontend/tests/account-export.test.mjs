import test from "node:test";
import assert from "node:assert/strict";
import {crc32} from "node:zlib";
import {buildAccountExcel} from "../src/components/contact/contactExcel.js";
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

test("Accounts XLSX is a genuine branded nine-column workbook, exact scope, safe literal text",()=>{
  const columns=["Code","Name","Type","Industry","City","Country","Owner","Status","Employees"].map((label,i)=>({label,value:r=>r[i]}));
  const rows=[["000001","=HYPERLINK(\"bad\")","Prospect","A & B","Mumbai","India","Maya","ACTIVE","25"],["000002","Other company","","","","","","",""]];
  const entries=unpackContactExcel(buildAccountExcel(rows.slice(0,1),columns,{selected:true,now:new Date("2026-11-30T00:00:00Z")}));
  const sheet=entries.get("xl/worksheets/sheet1.xml");
  assert.match(entries.get("xl/workbook.xml"),/name="Accounts"/);
  assert.match(sheet,/VSPH \| Accounts/);assert.match(sheet,/Selected accounts \| 1 account/);
  assert.match(sheet,/dimension ref="A1:I5"/);assert.match(sheet,/autoFilter ref="A4:I5"/);
  assert.match(sheet,/mergeCell ref="A1:I1"/);assert.match(sheet,/ySplit="4"/);
  assert.match(sheet,/000001/);assert.match(sheet,/=HYPERLINK\("bad"\)/);assert.match(sheet,/A &amp; B/);
  assert.doesNotMatch(sheet,/<f[ >]|<hyperlinks|000002|Other company/);
  assert.match(entries.get("xl/styles.xml"),/FF00255A/);
  assert.match(entries.get("xl/styles.xml"),/FF0069C8/);
  const full=unpackContactExcel(buildAccountExcel(rows,columns,{page:2})).get("xl/worksheets/sheet1.xml");
  assert.match(full,/Current page 2 \| 2 accounts/);assert.match(full,/autoFilter ref="A4:I6"/);
  assert.throws(()=>buildAccountExcel([],columns),/scope/);
  assert.throws(()=>buildAccountExcel(Array(21).fill(rows[0]),columns),/scope/);
  assert.throws(()=>buildAccountExcel(rows,columns.slice(0,6)),/scope/);
  assert.equal(safeSpreadsheetValue(rows[0][1]),"'"+rows[0][1]);
});

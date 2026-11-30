import test from "node:test";
import assert from "node:assert/strict";
import {crc32} from "node:zlib";
import {buildProjectExcel} from "../src/components/contact/contactExcel.js";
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


test("Projects XLSX has five branded columns, literal text and bounded scope",()=>{
 const columns=["Name","Type","Location","Date","Status"].map((label,i)=>({label,value:r=>r[i]}));
 const rows=[["=HYPERLINK(\"bad\")","Inbound","A & B","24 Nov 2026","Active"],["Excluded","Outbound","Delhi","Not set","Inactive"]];
 const entries=unpackContactExcel(buildProjectExcel(rows.slice(0,1),columns,{selected:true,now:new Date("2026-11-30T00:00:00Z")}));
 const sheet=entries.get("xl/worksheets/sheet1.xml");assert.match(entries.get("xl/workbook.xml"),/name="Projects"/);
 assert.match(sheet,/VSPH \| Projects/);assert.match(sheet,/Selected projects \| 1 project/);assert.match(sheet,/dimension ref="A1:E5"/);assert.match(sheet,/autoFilter ref="A4:E5"/);assert.match(sheet,/mergeCell ref="A1:E1"/);assert.match(sheet,/ySplit="4"/);
 assert.match(sheet,/=HYPERLINK\("bad"\)/);assert.match(sheet,/A &amp; B/);assert.doesNotMatch(sheet,/<f[ >]|<hyperlinks|Excluded/);
 assert.match(entries.get("xl/styles.xml"),/FF00255A/);assert.match(entries.get("xl/styles.xml"),/FF0069C8/);
 const all=unpackContactExcel(buildProjectExcel(rows,columns,{page:2})).get("xl/worksheets/sheet1.xml");assert.match(all,/Current page 2 \| 2 projects/);assert.match(all,/autoFilter ref="A4:E6"/);
 assert.throws(()=>buildProjectExcel([],columns),/scope/);assert.throws(()=>buildProjectExcel(Array(21).fill(rows[0]),columns),/scope/);assert.throws(()=>buildProjectExcel(rows,columns.slice(0,4)),/scope/);assert.equal(safeSpreadsheetValue(rows[0][0]),"'"+rows[0][0]);
});

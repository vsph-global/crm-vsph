import test from "node:test";
import assert from "node:assert/strict";
import { crc32 } from "node:zlib";
import { buildContactExcel } from "../src/components/contact/contactExcel.js";
import { contactInitials, pageRange, visibleSelection, relationshipLabel, safeSpreadsheetValue, contactsForExport, deleteContactIds, followupDateLabel } from "../src/components/contact/contactListUtils.js";

test("initials use actual names and handle missing names", () => {
  assert.equal(contactInitials({ contact_firstname: "  Arjun", contact_lastname: "Mehta" }), "AM");
  assert.equal(contactInitials({}), "?");
});
test("empty and partial final pages have accurate ranges", () => {
  assert.deepEqual(pageRange(1, 20, 0), { first: 0, last: 0, pages: 1 });
  assert.deepEqual(pageRange(2, 20, 26), { first: 21, last: 26, pages: 2 });
});
test("selection cannot include records outside the displayed page", () => {
  assert.deepEqual(visibleSelection(["a", "b"], [{ contact_id: "b" }, { contact_id: "c" }]), ["b"]);
});
test("relationship stage is not inferred from call status", () => {
  assert.equal(relationshipLabel(undefined), "Not set");
  assert.equal(relationshipLabel("CONNECTED"), "Not set");
  assert.equal(relationshipLabel("QUALIFIED"), "Qualified");
});


test("contact CSV neutralizes formula triggers, whitespace and full-width variants",()=>{
  for(const value of ["=1+1","+SUM(A1)","-1","@SUM(A1)","   =1","\ttext","\rtext","\ntext","\u200b  =1","＝1","＋1","－1","＠1"])assert.equal(safeSpreadsheetValue(value),"'"+value);
  for(const value of ["Priya Kapoor","CON-000021","a@example.test","A, \"B\""])assert.equal(safeSpreadsheetValue(value),value);
  assert.equal(safeSpreadsheetValue(null),"");
});
test("export is limited to current page and selected rows stay in display order",()=>{
  const rows=[{contact_id:"a"},{contact_id:"b"},{contact_id:"c"}];
  assert.deepEqual(contactsForExport(rows,[]),rows);
  assert.deepEqual(contactsForExport(rows,["c","off-page","a","a"]),[rows[0],rows[2]]);
  assert.deepEqual(visibleSelection(["a","a","off-page"],rows),["a"]);
});
test("bulk deletion is sequential, deduplicated and preserves failures",async()=>{
  const calls=[];
  const result=await deleteContactIds(["a","b","c","b"],async id=>{
    calls.push(id);
    if(id==="b")throw Error("offline");
    return {success:id==="c"};
  });
  assert.deepEqual(calls,["a","b","c"]);
  assert.deepEqual(result,{deleted:["c"],failed:["a","b"]});
});


test("relative follow-up labels use local calendar dates and preserve server due status",()=>{
  const now=new Date(2026,10,30,12);
  assert.equal(followupDateLabel(new Date(2026,10,27,23),true,now),"3 days overdue");
  assert.equal(followupDateLabel(new Date(2026,10,29,23),true,now),"1 day overdue");
  assert.equal(followupDateLabel(new Date(2026,10,30,9),true,now),"Due today");
  assert.equal(followupDateLabel(new Date(2026,10,30,17),false,now),"Due today");
  assert.equal(followupDateLabel(new Date(2026,11,1,9),false,now),"Due tomorrow");
  assert.equal(followupDateLabel(new Date(2026,11,2,9),false,now),"Due in 2 days");
  assert.equal(followupDateLabel(new Date(2026,10,29),false,now),"Scheduled");
  assert.equal(followupDateLabel(new Date(2026,11,1),true,now),"Due");
  assert.equal(followupDateLabel(new Date("invalid"),true,now),null);
  assert.equal(followupDateLabel(null,true,now),null);
  assert.equal(followupDateLabel(new Date(2027,0,1),false,new Date(2026,11,31,23)),"Due tomorrow");
});


// Inspect every stored ZIP entry with Node's independent CRC implementation.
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
test("Excel export is a styled OOXML workbook with exact selected scope and literal text",()=>{
  const columns=["Code","First name","Last name","Account","Email","Owner"].map((label,i)=>({label,value:r=>r[i]}));
  const records=[["00021","=HYPERLINK(\"bad\")","A & B <C>","東京 _x0041_","a@example.test","O'Neil"],["00022","Other","Contact","","",""]];
  const entries=unpackContactExcel(buildContactExcel(records.slice(0,1),columns,{selected:true,now:new Date("2026-11-30T00:00:00Z")}));
  assert.deepEqual([...entries.keys()],["[Content_Types].xml","_rels/.rels","xl/workbook.xml","xl/_rels/workbook.xml.rels","xl/styles.xml","xl/worksheets/sheet1.xml"]);
  const sheet=entries.get("xl/worksheets/sheet1.xml"),styles=entries.get("xl/styles.xml");
  assert.match(sheet,/dimension ref="A1:F5"/);
  assert.match(sheet,/autoFilter ref="A4:F5"/);
  assert.match(sheet,/ySplit="4".*state="frozen"/);
  assert.match(sheet,/Selected contacts \| 1 contact/);
  assert.match(sheet,/t="inlineStr"><is><t xml:space="preserve">00021/);
  assert.match(sheet,/=HYPERLINK\("bad"\)/);
  assert.match(sheet,/A &amp; B &lt;C&gt;/);
  assert.match(sheet,/東京 _x005F_x0041_/);
  assert.doesNotMatch(sheet,/<f[ >]|<hyperlinks|00022|Other/);
  assert.match(styles,/FF00255A/);assert.match(styles,/FF0069C8/);assert.match(styles,/FFF1F2F2/);
  assert.match(styles,/name val="Inter"/);
  assert.match(styles,/numFmtId="49"/);
  const page=unpackContactExcel(buildContactExcel(records,columns,{page:2})).get("xl/worksheets/sheet1.xml");
  assert.match(page,/Current page 2 \| 2 contacts/);
  assert.match(page,/autoFilter ref="A4:F6"/);
  assert.throws(()=>buildContactExcel([],columns),/scope/);
  assert.throws(()=>buildContactExcel(Array(21).fill(records[0]),columns),/scope/);
  assert.throws(()=>buildContactExcel([["x".repeat(32768)]],columns),/cell limit/);
});

test("Excel cells preserve valid Unicode while replacing invalid XML characters",()=>{
  const columns=Array.from({length:6},(_,i)=>({label:String(i),value:r=>r[i]}));
  const sheet=unpackContactExcel(buildContactExcel([["a\u0000b","👋","x\uD800y","x\u000By","line\r\nbreak","x\uFFFEy"]],columns)).get("xl/worksheets/sheet1.xml");
  assert.match(sheet,/a�b/);assert.match(sheet,/👋/);assert.match(sheet,/x�y/);
  assert.match(sheet,/line&#13;\nbreak/);
  assert.equal(sheet.includes("\u0000"),false);
});

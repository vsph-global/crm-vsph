import test from "node:test";
import assert from "node:assert/strict";
import { contactInitials, pageRange, visibleSelection, relationshipLabel, safeSpreadsheetValue, contactsForExport, deleteContactIds } from "../src/components/contact/contactListUtils.js";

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

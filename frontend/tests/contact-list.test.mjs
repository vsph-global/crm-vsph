import test from "node:test";
import assert from "node:assert/strict";
import { contactInitials, pageRange, visibleSelection, relationshipLabel } from "../src/components/contact/contactListUtils.js";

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

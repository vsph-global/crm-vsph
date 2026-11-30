import test from 'node:test';
import assert from 'node:assert/strict';
import { accountTypeLabel, accountStatusLabel, accountLocation, accountInitials } from '../src/components/account/accountListUtils.mjs';
test('type labels retain legacy competitor spelling and distinguish missing data',()=>{
  assert.equal(accountTypeLabel('COMPETITER'),'Competitor');
  assert.equal(accountTypeLabel('PROSPECT'),'Prospect');
  assert.equal(accountTypeLabel(null),'Not set');
});
test('status never defaults unknown values to active',()=>{
  assert.equal(accountStatusLabel('ACTIVE'),'Active');
  assert.equal(accountStatusLabel('INACTIVE'),'Inactive');
  assert.equal(accountStatusLabel('SUSPENDED'),'Not set');
});
test('location and initials are safe for incomplete data',()=>{
  assert.equal(accountLocation({account_city:' Mumbai ',account_country:'India'}),'Mumbai, India');
  assert.equal(accountLocation({}),'Not set');
  assert.equal(accountInitials('  Northstar  Retail  '),'NR');
  assert.equal(accountInitials(''),'?' );
});

test("account selection is page bounded and export retains display order",async()=>{
  const {visibleAccountSelection,accountsForExport}=await import("../src/components/account/accountListUtils.mjs");
  const rows=[{account_id:"a"},{account_id:"b"},{account_id:"c"}];
  assert.deepEqual(visibleAccountSelection(["c","off-page","a","c"],rows),["c","a"]);
  assert.deepEqual(accountsForExport(rows,["c","a"]),[rows[0],rows[2]]);
  assert.deepEqual(accountsForExport(rows,[]),rows);
});
test("delete only confirms actual affected rows, preserving errors and zeroes",async()=>{
  const {deleteAccountIds}=await import("../src/components/account/accountListUtils.mjs");
  const calls=[];
  const result=await deleteAccountIds(["a","b","c","d","a"],async id=>{
    calls.push(id);if(id==="c")throw Error("network");
    return {success:true,deletedCount:id==="a"?1:id==="d"?undefined:0};
  });
  assert.deepEqual(calls,["a","b","c","d"]);assert.deepEqual(result,{deleted:["a"],failed:["b","c","d"]});
});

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

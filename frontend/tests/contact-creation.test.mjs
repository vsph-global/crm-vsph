import test from 'node:test';
import assert from 'node:assert/strict';
import { contactAccountOptions } from '../src/components/contact/contactCreationUtils.js';

test('same company name preserves distinct record IDs', () => {
  const accounts = [{id:'a',name:'Acme'},{id:'b',name:'Acme'}];
  assert.deepEqual(contactAccountOptions(accounts,'acme','').map(a=>a.id), ['a','b']);
});
test('selected record survives filtering, including an unavailable contextual ID', () => {
  const accounts = [{id:'a',name:'Acme'},{id:'b',name:'Beta'}];
  assert.deepEqual(contactAccountOptions(accounts,' beta ','a').map(a=>a.id), ['a','b']);
  assert.deepEqual(contactAccountOptions(accounts,'beta','context'), [{id:'context',name:'Current account'},{id:'b',name:'Beta'}]);
});
test('empty query and missing selection preserve options without a fabricated account', () => {
  const accounts = [{id:'a',name:'Acme'}];
  assert.deepEqual(contactAccountOptions(accounts,'  ','').map(a=>a.id), ['a']);
  assert.deepEqual(contactAccountOptions([], 'none', ''), []);
});

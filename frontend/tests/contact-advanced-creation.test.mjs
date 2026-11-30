import test from 'node:test';
import assert from 'node:assert/strict';
import * as creation from '../src/components/contact/contactCreationUtils.js';

test('summary reflects only entered data and the exact linked account', () => {
  const draft = {contact_firstname:'  Ada ',contact_lastname:'Lovelace',contact_middlename:'',contact_designation:'Analyst',contact_account_fk:'b',contact_professional_email:'ada@example.test',contact_mobile:'',contact_phone:'123'};
  assert.deepEqual(creation.contactDraftSummary(draft,[{id:'a',name:'Same'},{id:'b',name:'Correct'}]),{name:'Ada Lovelace',designation:'Analyst',account:'Correct',email:'ada@example.test',phone:'123',requiredCount:2});
});
test('empty or incomplete draft does not invent data or completeness', () => {
  assert.deepEqual(creation.contactDraftSummary({contact_firstname:' ',contact_account_fk:'context'},[]),{name:'',designation:'',account:'Current account',email:'',phone:'',requiredCount:0});
});
test('repeat starts with a fresh default draft and only the original account context', () => {
  const defaults = {contact_firstname:'',contact_account_fk:'',contact_call_status:'CONNECTED'};
  const next = creation.newContactDraft(defaults,'context');
  assert.deepEqual(next,{...defaults,contact_account_fk:'context'});
  assert.notEqual(next,defaults);
  assert.equal(creation.newContactDraft(defaults).contact_account_fk,'');
});

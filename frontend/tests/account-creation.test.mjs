import test from "node:test";
import assert from "node:assert/strict";
import {accountDraft,validateAccountDraft,copyBillingAddress,accountTypeLabel,accountPayload} from "../src/components/account/accountCreationUtils.js";
test("account draft preserves existing editable fields and nested addresses",()=>{
  const draft=accountDraft({account_name:"Example",account_type:"COMPETITER",account_employees_size:0,account_owner_fk:"other",account_billing_address:[{billing_city:"Delhi"}],account_shipping_address:[{shipping_zip:"001"}]});
  assert.equal(draft.account_employees_size,0);
  assert.equal(draft.billing_city,"Delhi");
  assert.equal(draft.shipping_zip,"001");
  assert.equal(accountTypeLabel(draft.account_type),"Competitor");
  assert.equal(accountPayload(draft,"current",true).account_owner_fk,undefined);
  assert.equal(accountPayload(accountDraft(),"current",false).account_owner_fk,"current");
});
test("validation preserves optional type and existing email and phone rules",()=>{
  assert.deepEqual(validateAccountDraft({...accountDraft(),account_name:"Company"}),{});
  assert.deepEqual(Object.keys(validateAccountDraft({...accountDraft(),account_name:" ",account_email:"invalid",account_phone:"123"})),["account_name","account_email","account_phone"]);
});
test("billing copy replaces only shipping fields, including empty fields",()=>{
  const draft={...accountDraft(),billing_city:"Delhi",shipping_city:"Mumbai",shipping_zip:"12345",account_name:"Company"};
  const next=copyBillingAddress(draft);
  assert.equal(next.shipping_city,"Delhi");
  assert.equal(next.shipping_zip,"");
  assert.equal(next.account_name,"Company");
  assert.equal(draft.shipping_city,"Mumbai");
});

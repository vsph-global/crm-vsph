import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import Button from "../ui/Button";
import CreationSurface from "../ui/CreationSurface";
import { accountDraft, validateAccountDraft, copyBillingAddress, accountTypeLabel, accountPayload } from "../account/accountCreationUtils.js";
import { api } from "../../utils/api";
import { readSessionValue } from "../../utils/session.js";
import { INDUSTRIES } from "../../data/industries";
import toast from "react-hot-toast";

function AccountForm({isOpen,onClose,onSuccess,accountToEdit}) {
  const [draft,setDraft]=useState(()=>accountDraft(accountToEdit));
  const initial=useRef(JSON.stringify(draft));
  const lock=useRef(false);
  const [loading,setLoading]=useState(false);
  const [errors,setErrors]=useState({});
  const [error,setError]=useState("");
  const [types,setTypes]=useState([]);
  const [typeStatus,setTypeStatus]=useState("loading");
  const [attempt,setAttempt]=useState(0);
  const ownerId=readSessionValue("vsph_user_id");
  const ownerName=accountToEdit ? accountToEdit.owner?.user_name || "Existing account owner" : readSessionValue("vsph_user_name") || "Unknown user";

  useEffect(()=>{
    let active=true;
    api.get("/api/accounts/types").then(response=>{
      if (!response.success||!Array.isArray(response.data)) throw new Error("Could not load account types");
      if(active){setTypes(response.data);setTypeStatus("ready");}
    }).catch(()=>{if(active)setTypeStatus("error");});
    return ()=>{active=false;};
  },[attempt]);

  function change(name,value){
    setDraft(previous=>({...previous,[name]:value}));
    setErrors(previous=>({...previous,[name]:undefined}));
  }
  function requestClose(){
    if(lock.current||loading)return;
    if(initial.current!==JSON.stringify(draft)&&!window.confirm("Discard unsaved account changes?"))return;
    onClose();
  }
  async function submit(event){
    event.preventDefault();
    if(lock.current||loading)return;
    const validation=validateAccountDraft(draft);
    setErrors(validation);
    setError("");
    if(Object.keys(validation).length){
      requestAnimationFrame(()=>document.getElementById("account-field-"+Object.keys(validation)[0])?.focus());
      return;
    }
    if(!ownerId){setError("User is not logged in.");return;}
    lock.current=true;
    setLoading(true);
    try {
      const payload=accountPayload(draft,ownerId,accountToEdit?JSON.parse(initial.current):null);
      if(accountToEdit&&!Object.keys(payload).length){onClose();return;}
      const result=accountToEdit ? await api.put("/api/accounts/"+accountToEdit.account_id,payload) : await api.post("/api/accounts",payload);
      if(!result.success){setError(result.message||"Could not save account.");return;}
      toast.success(accountToEdit?"Account updated successfully!":"Account created successfully!");
      onSuccess();
      onClose();
    } catch(err){setError(err.message||"Could not save account.");}
    finally{lock.current=false;setLoading(false);}
  }

  const field=(name,label,type="text",placeholder="",step)=> {
    const id="account-field-"+name;
    return <div className="creation-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} name={name} type={type} step={step} placeholder={placeholder} value={draft[name]??""}
        onChange={event=>change(name,event.target.value)} data-creation-initial-focus={name==="account_name"?"":undefined}
        aria-required={name==="account_name"?true:undefined} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name]?id+"-error":undefined}/>
      {errors[name]&&<p id={id+"-error"} role="alert">{errors[name]}</p>}
    </div>;
  };
  const address=(prefix)=><div className="account-address-fields">
    {field(prefix+"_street","Street")}
    <div className="creation-field-row">{field(prefix+"_city","City")}{field(prefix+"_state","State / province")}</div>
    <div className="creation-field-row">{field(prefix+"_zip","Postal code")}{field(prefix+"_country","Country")}</div>
  </div>;
  const type=accountTypeLabel(draft.account_type);
  const typeOptions=Array.from(new Set([...types,...(type?[type]:[])]));
  const industryOptions=Array.from(new Set([...INDUSTRIES,...(draft.account_industry?[draft.account_industry]:[])]));
  return <CreationSurface isOpen={isOpen} onClose={requestClose} title={accountToEdit?"Edit account":"New account"} busy={loading}
    headerActions={<p>Owner: {ownerName}</p>} footer={<>
      <Button type="button" variant="secondary" disabled={loading} onClick={requestClose}>Cancel</Button>
      <Button type="submit" form="add-account-form" disabled={loading}>{loading?<><Loader2 size={16} className="animate-spin mr-2"/>Saving...</>:accountToEdit?"Save account":"Create account"}</Button>
    </>}>
    <form id="add-account-form" onSubmit={submit} noValidate>
      {error&&<div role="alert" className="creation-account-error">{error}</div>}
      <fieldset disabled={loading} inert={loading||undefined} className="creation-quick-fields account-creation-fields">
        {field("account_name","Account name *","text","Company name")}
        <div className="creation-field">
          <label htmlFor="account-field-account_type">Account type</label>
          <select id="account-field-account_type" value={type} disabled={typeStatus!=="ready"} onChange={event=>change("account_type",event.target.value)}>
            <option value="" disabled={Boolean(accountToEdit?.account_type)}>Not specified</option>
            {typeOptions.map(value=><option key={value} value={value}>{value}</option>)}
          </select>
          {typeStatus==="loading"&&<span role="status" className="creation-help">Loading account types…</span>}
          {typeStatus==="error"&&<div className="creation-lookup-error"><span role="status">Account types unavailable.</span><button type="button" onClick={()=>{setTypeStatus("loading");setAttempt(value=>value+1);}}>Retry account types</button></div>}
        </div>
        <div className="creation-field">
          <label htmlFor="account-field-account_industry">Industry</label>
          <select id="account-field-account_industry" value={draft.account_industry} onChange={event=>change("account_industry",event.target.value)}>
            <option value="">Not specified</option>
            {industryOptions.map(value=><option key={value} value={value}>{value}</option>)}
          </select>
        </div>
        {field("account_email","Email","email","contact@example.com")}
        {field("account_phone","Phone","tel","10-digit number")}
        {field("account_website","Website","text","www.example.com")}
        <details className="account-creation-section">
          <summary>Company details</summary>
          <div className="account-address-fields">
            {field("account_employees_size","Employee size","number")}
            {field("account_annual_revenue","Annual revenue","number","","0.01")}
            <div className="creation-field"><label htmlFor="account-field-account_description">Description</label><textarea id="account-field-account_description" rows={3} value={draft.account_description} onChange={event=>change("account_description",event.target.value)}/></div>
          </div>
        </details>
        <details className="account-creation-section">
          <summary>Billing address</summary>
          {address("billing")}
        </details>
        <details className="account-creation-section">
          <summary>Shipping address</summary>
          <button type="button" className="account-copy-address" onClick={()=>{if(["street","city","state","zip","country"].some(key=>draft["shipping_"+key])&&!window.confirm("Replace the shipping address with the billing address?"))return;setDraft(copyBillingAddress);}}>Copy billing address</button>
          {address("shipping")}
        </details>
      </fieldset>
    </form>
  </CreationSurface>;
}
export default function AddAccountModal(props){
  if(!props.isOpen)return null;
  return <AccountForm key={props.accountToEdit?.account_id||"new"} {...props}/>;
}

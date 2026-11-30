import {requiredActivityFields} from "../contact/contactMotionUtils.js";
export const CALL_OUTCOMES=["RINGING","PITCH_DONE","NOT_INTERESTED","NOT_RELEVANT","LEFT_ORGANIZATION","NOT_AVAILABLE","CONNECTED","NOT_CONNECTED","WRONG_NUMBER","DNC"];
export const newCallDraft=()=>({contactId:"",subject:"",description:"",outcome:""});
export function callDraftErrors(draft,contacts){
  const errors={};
  if(!contacts.some(contact=>contact.contact_id===draft.contactId))errors.contactId="Select a contact.";
  Object.assign(errors,requiredActivityFields("call",draft));
  if(draft.subject.length>191)errors.subject="Use at most 191 characters.";
  if(draft.description.length>191)errors.description="Use at most 191 characters.";
  if(draft.outcome&&!CALL_OUTCOMES.includes(draft.outcome))errors.outcome="Choose a valid outcome.";
  return errors;
}
export function callDraftPayload(draft){
  return {call_contact_fk:draft.contactId,call_subject:draft.subject.trim(),call_description:draft.description.trim(),call_outcome:draft.outcome||null};
}
export function callDraftDirty(draft){
  return Object.values(draft).some(Boolean);
}

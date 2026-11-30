import {canDoAction} from "./modules.js";

// Shared list/detail projection. Never return a related record from a different
// tenant, even for platform administrators. Preserve legitimate scalar FKs for
// existing edit forms only; related names and links require independent VIEW.
export const opportunityRelationInclude={
  opportunity_owner:{select:{user_name:true,tenant_fk:true}},
  opportunity_account:{select:{account_name:true,tenant_fk:true,account_deleted_at:true}},
  opportunity_contact:{select:{contact_firstname:true,contact_lastname:true,tenant_fk:true,contact_deleted_at:true}},
};
export function serializeOpportunity(row,user){
  const owner=row.opportunity_owner,account=row.opportunity_account,contact=row.opportunity_contact;
  const validOwner=Boolean(owner&&owner.tenant_fk===row.tenant_fk);
  const validAccount=Boolean(account&&account.tenant_fk===row.tenant_fk&&!account.account_deleted_at);
  const validContact=Boolean(contact&&contact.tenant_fk===row.tenant_fk&&!contact.contact_deleted_at);
  const accountView=canDoAction(user,"ACCOUNTS","VIEW"),contactView=canDoAction(user,"CONTACTS","VIEW"),edit=canDoAction(user,"OPPORTUNITIES","EDIT");
  return {...row,
    opportunity_owner_fk:validOwner?row.opportunity_owner_fk:null,
    opportunity_owner:validOwner?{user_name:owner.user_name}:null,
    opportunity_account_fk:validAccount&&(accountView||edit)?row.opportunity_account_fk:null,
    opportunity_account:validAccount&&accountView?{account_name:account.account_name}:null,
    opportunity_contact_fk:validContact&&(contactView||edit)?row.opportunity_contact_fk:null,
    opportunity_contact:validContact&&contactView?{contact_firstname:contact.contact_firstname,contact_lastname:contact.contact_lastname}:null,
  };
}

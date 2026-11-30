import { useState, useEffect, useCallback } from "react";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Plus, Search, Eye, Edit2, Loader2, Trash2, Users,
} from "lucide-react";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import { api } from "../utils/api";
import { exportCsv } from "../utils/csv";
import AddContactModal from "../components/modals/AddContactModal";
import ConDetailView from "../components/ConDetailView";
import { ContactSkeleton } from "../components/contact/ContactMotion";
import { canDoAction } from "../utils/modules";
import toast from "react-hot-toast";

const formatName = (c) =>
  [c.contact_salutation, c.contact_firstname, c.contact_lastname, c.contact_suffix]
    .filter(Boolean)
    .join(" ") || "—";

const Contacts = () => {
  const [totalRecords, setTotalRecords] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectAll, setSelectAll] = useState(false);
  const [selectedRows, setSelectedRows] = useState([]);
  const [contactsData, setContactsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [limit] = useState(20);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [contactToEdit, setContactToEdit] = useState(null);
  const [searchParams] = useSearchParams();
  const { contactCode } = useParams();
  const legacyId = searchParams.get("contact_id");
  const lookup = contactCode ? "code:" + contactCode : legacyId ? "id:" + legacyId : "";
  const [resolution, setResolution] = useState(null);
  const listedContact = contactsData.find(c => contactCode ? c.contact_code === contactCode : legacyId && c.contact_id === legacyId);
  const resolvedContact = listedContact || (resolution?.lookup === lookup ? resolution.contact : null);
  const viewContactId = resolvedContact?.contact_id;
  const lookupError = resolution?.lookup === lookup ? resolution.error : "";
  const [lookupAttempt, setLookupAttempt] = useState(0);
  useEffect(() => {
    if (!lookup || listedContact) return;
    let active = true;
    const endpoint = contactCode ? "/api/contacts/by-code/" + encodeURIComponent(contactCode) : "/api/contacts/" + encodeURIComponent(legacyId);
    api.get(endpoint).then(result => {
      if (!result.success || !result.data?.contact_id || !result.data?.contact_code) {
        const error = new Error("Contact not found.");
        error.status = 404;
        throw error;
      }
      if (active) setResolution({lookup, contact: result.data});
    }).catch(error => {
      if (active) setResolution({lookup, error: error.status === 404 ? "Contact not found." : "Could not load contact."});
    });
    return () => { active = false; };
  }, [lookup, contactCode, legacyId, listedContact, lookupAttempt]);
  const canCreate = canDoAction("CONTACTS", "CREATE");
  const canEdit = canDoAction("CONTACTS", "EDIT");
  const canDelete = canDoAction("CONTACTS", "DELETE");
  const navigate = useNavigate();
  const setViewContactId = (id) => {
    const next = new URLSearchParams(searchParams);
    next.delete("contact_id");
    next.delete("contact_view");
    const record = contactsData.find(c => c.contact_id === id);
    const path = record?.contact_code ? "/v2/contacts/" + encodeURIComponent(record.contact_code) : "/v2/contacts";
    if (id && !record?.contact_code) next.set("contact_id", id);
    navigate({pathname:path, search:next.toString()}, {replace: !id});
  };

  const fetchContacts = useCallback(async () => {
    try {
      setLoading(true);
      const query = `?page=${currentPage}&limit=${limit}${
        searchTerm ? `&search=${encodeURIComponent(searchTerm)}` : ""
      }`;
      const response = await api.get(`/api/contacts${query}`);
      if (response.success) {
        setContactsData(response.data);
        setTotalRecords(response.pagination.totalRecords);
      }
    } catch (error) {
      console.error("Failed to fetch contacts", error);
      toast.error("Failed to load contacts");
    } finally {
      setLoading(false);
    }
  }, [currentPage, limit, searchTerm]);

  useEffect(() => {
    const t = setTimeout(() => fetchContacts(), 300);
    return () => clearTimeout(t);
  }, [fetchContacts]);

  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedRows([]);
      setSelectAll(false);
    } else {
      setSelectedRows(contactsData.map((c) => c.contact_id));
      setSelectAll(true);
    }
  };

  const toggleRow = (id) => {
    if (selectedRows.includes(id)) {
      setSelectedRows(selectedRows.filter((r) => r !== id));
      setSelectAll(false);
    } else {
      const next = [...selectedRows, id];
      setSelectedRows(next);
      if (next.length === contactsData.length) setSelectAll(true);
    }
  };

  const handleDelete = async (contact) => {
    const name = [contact.contact_firstname, contact.contact_lastname].filter(Boolean).join(" ") || "this contact";
    if (!window.confirm(`Delete ${name}?`)) return;
    const res = await api.delete(`/api/contacts/${contact.contact_id}`);
    if (res.success) {
      toast.success("Contact deleted");
      setSelectedRows([]);
      setSelectAll(false);
      fetchContacts();
    } else {
      toast.error(res.message || "Could not delete contact");
    }
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Delete ${selectedRows.length} selected contact(s)?`)) return;
    const results = await Promise.all(selectedRows.map((id) => api.delete(`/api/contacts/${id}`)));
    if (results.every((res) => res.success)) {
      toast.success("Contacts deleted");
      setSelectedRows([]);
      setSelectAll(false);
      fetchContacts();
    } else {
      toast.error("Some contacts could not be deleted");
      fetchContacts();
    }
  };

  if (legacyId && !contactCode && resolvedContact?.contact_code) {
    const next = new URLSearchParams(searchParams);
    next.delete("contact_id");
    return <Navigate replace to={{pathname:"/v2/contacts/"+encodeURIComponent(resolvedContact.contact_code),search:next.toString()}}/>;
  }
  if (lookup && !viewContactId) {
    return <section className="cw-workspace p-6 text-vsph-navy">
      <button type="button" className="text-vsph-core-blue underline" onClick={() => setViewContactId(null)}>Back to contacts</button>
      {lookupError ? <div role="alert" className="mt-4">{lookupError} <button type="button" className="underline ml-2" onClick={() => {setResolution(null);setLookupAttempt(v=>v+1);}}>Retry</button></div> : <ContactSkeleton view={searchParams.get("contact_view")==="opportunities"?"opportunities":"activity"}/>}
    </section>;
  }
  if (viewContactId) {
    const index=contactsData.findIndex(contact=>contact.contact_id===viewContactId);
    const neighbors=!loading&&index>=0?{previous:contactsData[index-1]?.contact_id,next:contactsData[index+1]?.contact_id,position:index+1,total:contactsData.length}:null;
    return <ConDetailView key={viewContactId} isOpen onClose={() => setViewContactId(null)} contactId={viewContactId} onChanged={fetchContacts} neighbors={neighbors} onNavigate={setViewContactId}/>;
  }

  return (
    <div className="flex flex-col h-full bg-page-bg animate-fade-in relative overflow-hidden">
      {/* Page Header */}
      <PageHeader
        title="Contacts"
        description="Manage your organization's contacts and relationships"
        exportData={{
          filename: "contacts.csv",
          onExport: () =>
            exportCsv("contacts.csv", contactsData, [
              { label: "Code", value: (row) => row.contact_code },
              { label: "First name", value: (row) => row.contact_firstname },
              { label: "Last name", value: (row) => row.contact_lastname },
              { label: "Account", value: (row) => row.account?.account_name },
              { label: "Email", value: (row) => row.contact_professional_email || row.contact_personal_email },
              { label: "Owner", value: (row) => row.contact_owner?.user_name },
            ]),
        }}
        primaryAction={{
          label: "New contact",
          icon: <Plus size={16} />,
          onClick: () => setIsAddModalOpen(true),
        }}
      />

      {/* Search & Actions Bar */}
      <div className="px-8 py-4 border-b border-border surface flex items-center justify-between shrink-0">
        <div className="relative w-80">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search size={18} className="text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="Search contacts&hellip;"
            className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg text-sm focus:ring-2 focus:ring-vsph-core-blue focus:border-vsph-core-blue"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-3 text-sm">
          {canDelete && selectedRows.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBulkDelete}
              className="gap-2 font-semibold text-danger border border-rose-100 hover:bg-rose-50"
            >
              <Trash2 size={16} /> Delete selected ({selectedRows.length})
            </Button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 p-8 overflow-hidden flex flex-col">
        <div className="card flex-1 flex flex-col overflow-hidden">
          <div className="overflow-auto flex-1">
            <div className="table-container">
              <table className="table-modern" style={{ tableLayout: "fixed" }}>
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className="w-10 min-w-[44px] max-w-[44px] text-center z-10">
                      {canDelete && (
                        <input
                          type="checkbox"
                          className="rounded border-slate-300 text-vsph-core-blue focus:ring-vsph-core-blue cursor-pointer"
                          checked={selectAll}
                          onChange={toggleSelectAll}
                        />
                      )}
                    </th>
                    <th className="w-80 min-w-[240px]">Contact Name</th>
                    <th className="w-48 min-w-[144px]">Code</th>
                    <th className="w-64 min-w-[192px]">Account</th>
                    <th className="w-56 min-w-[168px]">Email</th>
                    <th className="w-48 min-w-[144px]">Owner</th>
                    <th className="w-40 min-w-[128px] text-center">Call Status</th>
                    <th className="w-24 min-w-[96px] text-center sticky right-0 shadow-[-1px_0_0_rgba(0,0,0,0.05)] z-10">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-surface">
                  {loading ? (
                    <tr>
                      <td colSpan="8" className="py-24 text-center text-secondary">
                        <div className="flex flex-col items-center justify-center gap-3">
                          <Loader2 className="animate-spin text-vsph-core-blue" size={28} />
                          <p className="text-sm font-medium">Loading contacts&hellip;</p>
                        </div>
                      </td>
                    </tr>
                  ) : contactsData.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="py-24 text-center text-secondary font-medium">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Users size={48} className="text-slate-200 mx-auto" />
                          <p>No contacts found.</p>
                          {canCreate && (
                            <button
                              onClick={() => setIsAddModalOpen(true)}
                              className="mt-3 text-xs font-semibold text-vsph-core-blue hover:underline"
                            >
                              Add your first contact
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    contactsData.map((contact) => (
                      <tr
                        key={contact.contact_id}
                        className={`hover:bg-vsph-light-blue/20 group cursor-pointer transition-colors ${selectedRows.includes(contact.contact_id) ? "bg-vsph-light-blue/30" : ""}`}
                      >
                        <td className="border-b border-border px-6 py-4 text-center">
                          {canDelete && (
                            <input
                              type="checkbox"
                              className="rounded border-slate-300 text-vsph-core-blue focus:ring-vsph-core-blue cursor-pointer"
                              checked={selectedRows.includes(contact.contact_id)}
                              onChange={(e) => { e.stopPropagation(); toggleRow(contact.contact_id); }}
                            />
                          )}
                        </td>
                        <td
                          className="border-b border-border px-6 py-4 font-medium text-sidebar hover:underline cursor-pointer truncate group-hover:text-vsph-core-blue"
                          onClick={(e) => { e.preventDefault(); setViewContactId(contact.contact_id); }}
                        >
                          {formatName(contact)}
                        </td>
                        <td className="border-b border-border px-6 py-4 text-xs text-slate-500 font-mono truncate">
                          {contact.contact_code || "-"}
                        </td>
                        <td
                          className="border-b border-border px-6 py-4 text-vsph-core-blue hover:underline cursor-pointer truncate group-hover:text-sidebar"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (contact.contact_account_fk) navigate(`/v2/accounts?account_id=${contact.contact_account_fk}`);
                          }}
                        >
                          {contact.account?.account_name || "-"}
                        </td>
                        <td className="border-b border-border px-6 py-4 text-slate-600 truncate">
                          {contact.contact_professional_email || contact.contact_personal_email || "-"}
                        </td>
                        <td className="border-b border-border px-6 py-4 text-slate-600 truncate">
                          {contact.contact_owner?.user_name || "-"}
                        </td>
                        <td className="border-b border-border px-6 py-4 text-center">
                          {contact.contact_call_status ? (
                            <span className="px-2 py-1 bg-vsph-light-blue/20 text-vsph-core-blue text-xs rounded font-medium">
                              {contact.contact_call_status.replace(/_/g, " ")}
                            </span>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className={`px-6 py-4 text-center sticky right-0 group-hover:bg-vsph-light-blue/20 shadow-[-1px_0_0_rgba(0,0,0,0.05)] ${selectedRows.includes(contact.contact_id) ? "bg-vsph-light-blue/30" : "bg-surface"}`}>
                          <div className="flex items-center justify-center gap-2 opacity-70 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => setViewContactId(contact.contact_id)}
                              className="btn-icon"
                              title="View"
                            >
                              <Eye size={16} />
                            </button>
                            {canEdit && (
                              <button
                                onClick={() => { setContactToEdit(contact); setIsAddModalOpen(true); }}
                                className="btn-icon"
                                title="Edit"
                              >
                                <Edit2 size={16} />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                onClick={(e) => { e.stopPropagation(); handleDelete(contact); }}
                                className="p-2 rounded text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                                title="Delete"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div className="px-8 py-4 border-t border-border surface flex items-center justify-between shrink-0">
            <span className="text-xs text-secondary font-medium">
              Showing {totalRecords === 0 ? 0 : (currentPage - 1) * limit + 1} to{" "}
              {Math.min(currentPage * limit, totalRecords)} of {totalRecords} records
            </span>
            <div className="flex items-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage * limit >= totalRecords}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      </div>

      <AddContactModal
        isOpen={isAddModalOpen}
        onClose={() => { setIsAddModalOpen(false); setContactToEdit(null); }}
        onSuccess={fetchContacts}
        contactToEdit={contactToEdit}
      />
    </div>
  );
};

export default Contacts;

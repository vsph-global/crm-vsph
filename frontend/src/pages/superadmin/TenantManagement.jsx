import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import {
  Building2, Plus, Trash2, Edit3, Search, Users, ArrowRight, Loader2,
  UserPlus, ExternalLink,
} from 'lucide-react'
import { api } from '../../utils/api'
import toast from 'react-hot-toast'
import TenantFormModal from '../../components/superadmin/TenantFormModal'

const TenantManagement = () => {
  const [tenants, setTenants] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const fetchTenants = useCallback(async () => {
    try {
      const res = await api.get('/api/tenants')
      if (res.success) setTenants(res.data)
    } catch (err) {
      console.error('Error fetching organizations:', err)
      toast.error('Could not load organizations')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(()=>{const timer=setTimeout(()=>void fetchTenants(),0);return()=>clearTimeout(timer)},[fetchTenants])
  const openCreate=()=>{setEditing(null);setFormOpen(true)}
  const openEdit=record=>{setEditing(record);setFormOpen(true)}
  const closeForm=()=>{setFormOpen(false);setEditing(null);if(searchParams.get('new')==='1')setSearchParams({}, {replace:true})}
  const onSaved=async record=>{
    await fetchTenants()
    if(!editing&&record?.tenant_id)navigate(`/superadmin/tenants/${record.tenant_id}/users`)
  }

  const deleteTenant = async (t) => {
    if (!confirm(`Delete "${t.tenant_name}"? All employees and CRM data for this organization will be removed.`)) return
    try {
      const res = await api.delete(`/api/tenants/${t.tenant_id}`)
      if (!res.success) throw new Error(res.message || 'Could not delete organization')
      toast.success('Organization deleted')
      fetchTenants()
    } catch (err) {
      toast.error(err.message || 'Could not delete organization')
    }
  }

  const filtered = tenants.filter((t) => {
    const q = search.toLowerCase()
    return t.tenant_name?.toLowerCase().includes(q) || t.tenant_code?.toLowerCase().includes(q)
  })

  return (
    <div className="animate-fade-in bg-page-bg min-h-screen">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-[11px] font-bold tracking-[0.14em] text-secondary">PLATFORM / ORGANIZATIONS</p>
          <h1 className="text-sidebar text-3xl font-semibold tracking-tight mt-1">Organizations</h1>
          <p className="text-secondary text-sm mt-1">
            Every client workspace on the CRM. Add their people from the Employees page.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Link
            to="/superadmin/users?new=1"
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-vsph-core-blue text-white text-sm font-semibold hover:bg-vsph-navy transition-colors shadow-sm"
          >
            <UserPlus size={18} /> Create employee
          </Link>
          <a
            href={import.meta.env.VITE_CENTRAL_PLATFORM_URL || 'https://apps.vsph.in'}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg border border-sidebar text-sidebar text-sm font-semibold hover:bg-sidebar hover:text-white transition-colors"
          >
            <ExternalLink size={16} /> apps.vsph.in
          </a>
        </div>
      </div>

      {/* Centralized onboarding notice */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 rounded-xl bg-vsph-core-blue/5 border border-vsph-core-blue/20 p-6 mb-6">
        <div className="max-w-2xl">
          <p className="text-[11px] font-bold tracking-[0.14em] text-vsph-core-blue">CENTRALIZED ONBOARDING</p>
          <h2 className="text-sidebar text-xl font-semibold tracking-tight mt-2">New clients start at apps.vsph.in</h2>
          <p className="text-secondary text-sm mt-1 leading-relaxed">
            Create the organization, assign CRM and send the first administrator invitation from the central
            platform. CRM receives the organization automatically and stays the source of truth for CRM data.
            Use <span className="font-semibold text-sidebar">Internal support</span> only to repair or maintain
            an existing setup.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0">
          <a
            href={import.meta.env.VITE_CENTRAL_PLATFORM_URL || 'https://apps.vsph.in'}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-vsph-core-blue text-white text-sm font-semibold hover:bg-vsph-navy transition-colors"
          >
            Open central platform <ArrowRight size={16} />
          </a>
          <button
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg border border-border bg-surface text-sidebar text-sm font-semibold hover:border-sidebar transition-colors"
            title="Internal support only"
          >
            <Plus size={16} /> Internal support
          </button>
        </div>
      </div>

      <div className="card border-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 border-b border-border">
          <div>
            <h2 className="text-sidebar text-lg font-semibold">All organizations</h2>
            <p className="text-xs text-secondary mt-0.5">Identity and CRM entitlement come from the central platform.</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or code"
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-border text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vsph-core-blue"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table-modern min-w-[820px]">
            <thead>
              <tr>
                <th>Organization</th>
                <th>Plan</th>
                <th>Status</th>
                <th>CRM access</th>
                <th>Employees</th>
                <th>Accounts</th>
                <th>Created</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-14 text-center text-secondary">
                    <Loader2 size={24} className="animate-spin text-vsph-core-blue mx-auto mb-2" />
                    Loading organizations...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-14 text-center text-secondary">
                    {tenants.length === 0
                      ? 'No organizations yet. New commercial clients are onboarded at apps.vsph.in.'
                      : 'No organizations match your search.'}
                  </td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr key={t.tenant_id} className="hover:bg-vsph-light-blue/20 transition-colors">
                    <td className="border-b border-border px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-lg bg-vsph-light-blue/20 text-vsph-core-blue grid place-items-center shrink-0">
                          <Building2 size={18} />
                        </span>
                        <div className="min-w-0">
                          <span className="block font-semibold text-sidebar truncate">{t.tenant_name}</span>
                          <span className="block text-xs text-slate-500 font-mono">{t.tenant_code}</span>
                        </div>
                      </div>
                    </td>
                    <td className="border-b border-border px-6 py-4">
                      <span className="inline-flex px-2.5 py-1 rounded-md text-xs font-medium bg-vsph-light-blue/20 text-vsph-core-blue">
                        {t.tenant_plan}
                      </span>
                    </td>
                    <td className="border-b border-border px-6 py-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-md text-xs font-semibold ${
                        t.tenant_status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          : 'bg-rose-50 text-rose-700 border-rose-100'
                      }`}>
                        {t.tenant_status}
                      </span>
                    </td>
                    <td className="border-b border-border px-6 py-4">
                      <div className="space-y-1">
                        <span className={`inline-flex px-2.5 py-1 rounded-md text-xs font-semibold ${
                          t.tenant_entitlements?.[0]?.entitlement_status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                            : t.tenant_entitlements?.[0]?.entitlement_status === 'SUSPENDED'
                              ? 'bg-amber-50 text-amber-700 border-amber-100'
                              : t.tenant_entitlements?.[0]?.entitlement_status === 'EXPIRED' || t.tenant_entitlements?.[0]?.entitlement_status === 'REVOKED'
                                ? 'bg-rose-50 text-rose-700 border-rose-100'
                                : 'bg-slate-50 text-slate-600 border-slate-100'
                        }`}>
                          {t.tenant_entitlements?.[0]?.entitlement_status || 'UNKNOWN'}
                        </span>
                        <span className="block text-[10px] text-secondary">
                          {t.external_organization_id ? `Synced ${t.tenant_sync_status || ''}`.trim() : 'Not linked to platform'}
                        </span>
                      </div>
                    </td>
                    <td className="border-b border-border px-6 py-4 text-slate-600">{t._count?.tenant_users ?? 0}</td>
                    <td className="border-b border-border px-6 py-4 text-slate-600">{t._count?.tenant_accounts ?? 0}</td>
                    <td className="border-b border-border px-6 py-4 text-slate-500 text-xs">
                      {t.tenant_created_at ? new Date(t.tenant_created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="border-b border-border px-6 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/superadmin/tenants/${t.tenant_id}/users`}
                          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-border text-xs font-semibold text-sidebar hover:border-vsph-core-blue hover:text-vsph-core-blue transition-colors"
                          title="Manage employees"
                        >
                          <Users size={15} /> Employees
                        </Link>
                        <button onClick={() => openEdit(t)} className="p-2 rounded-md text-slate-500 hover:text-vsph-core-blue hover:bg-vsph-light-blue/20 transition-colors" title="Edit organization" aria-label={"Edit "+t.tenant_name}>
                          <Edit3 size={16} />
                        </button>
                        <button onClick={() => deleteTenant(t)} className="p-2 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors" title="Delete organization">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <TenantFormModal isOpen={formOpen||searchParams.get('new')==='1'} record={editing} onClose={closeForm} onSaved={onSaved}/>
    </div>
  )
}

export default TenantManagement

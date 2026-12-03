import { useEffect, useRef, useState } from 'react'
import {
  Copy, Loader2, Mail, ShieldCheck, UserPlus, Search, X,
} from 'lucide-react'
import Button from '../components/ui/Button'
import InviteEmployeeModal from '../components/modals/InviteEmployeeModal'
import EmployeeAccessModal from '../components/modals/EmployeeAccessModal'
import { moduleLabel, currentOrgRole, userRoleLabel } from '../utils/modules'
import { api } from '../utils/api'
import { readSessionValue } from '../utils/session.js'
import { mayManageEmployee } from '../components/team/accessDraft.js'
import toast from 'react-hot-toast'
import { initialsOf } from '../utils/profile'
import { memberStatus, memberCounts, filterMembers } from '../components/team/memberDirectory.js'
import { memberLifecycleOptions, lifecyclePatch, mergeLifecycleResult } from '../components/team/memberLifecycle.js'
import MemberActions from '../components/team/MemberActions'
import MemberLifecycleDialog from '../components/team/MemberLifecycleDialog'
import './teamWorkspace.css'

const roleLabel = (employee) =>
  employee.user_is_tenant_owner ? 'Organization Super Admin' : userRoleLabel(employee.user_role)

const Team = () => {
  const currentUserId = readSessionValue('vsph_user_id')
  const actorRole = currentOrgRole()
  const canManage = ['ORG_ADMIN', 'ORG_SUPER_ADMIN'].includes(actorRole)

  const [employees, setEmployees] = useState([])
  const [work, setWork] = useState(null)
  const [view, setView] = useState('members')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const searchRef = useRef(null)
  const statusRef = useRef(null)
  const [directoryError, setDirectoryError] = useState('')
  const [loading, setLoading] = useState(canManage)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [accessFor, setAccessFor] = useState(null)
  const [devLink, setDevLink] = useState('')
  const [busy, setBusy] = useState(null)
  const operationLock = useRef(false)
  const loadSequence = useRef(0)
  const actionTrigger = useRef(null)
  const [lifecycle, setLifecycle] = useState(null)
  const [operationNotice, setOperationNotice] = useState('')

  const fetchEmployees = async () => {
    const sequence = ++loadSequence.current
    try {
      setDirectoryError('')
      const [res, metrics] = await Promise.all([
        api.get('/api/organization/employees'),
        api.get('/api/dashboard/metrics').catch(() => null),
      ])
      if (sequence !== loadSequence.current) return false
      if (res.success && Array.isArray(res.data)) setEmployees(res.data)
      else setDirectoryError(res.message || 'Could not load employees')
      if (metrics?.success) setWork(metrics.data?.work || null)
      return Boolean(res.success && Array.isArray(res.data))
    } catch (err) {
      console.error('Error fetching employees:', err)
      if (sequence === loadSequence.current) setDirectoryError('Could not load employees')
      return false
    } finally {
      if (sequence === loadSequence.current) setLoading(false)
    }
  }


  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (canManage) fetchEmployees()
  }, [canManage])

  // The PATCH response contains authoritative grants. Update the row before
  // closing the editor, so immediate reopening never captures the old grants.
  const applySavedAccess = (updated) => {
    if (!updated?.user_id) return;
    setEmployees(previous => previous.map(employee => employee.user_id === updated.user_id
      ? { ...employee, ...updated } : employee));
  };

  const openLifecycle = (kind, employee, trigger) => {
    if (operationLock.current) return
    actionTrigger.current = trigger
    setLifecycle({kind, employee})
  }
  const closeLifecycle = () => {
    setLifecycle(null)
    const trigger = actionTrigger.current
    requestAnimationFrame(() => {
      if (trigger?.isConnected && !trigger.disabled) trigger.focus({preventScroll:true})
      else searchRef.current?.focus()
    })
  }
  const updateEmployee = async (kind, role) => {
    if (operationLock.current) throw Error('Another employee operation is in progress.')
    const employee = employees.find(item => item.user_id === lifecycle?.employee.user_id)
    if (!employee || employee.user_role !== lifecycle.employee.user_role || employee.user_status !== lifecycle.employee.user_status) throw Error('Employee details changed. Close this dialog and review the current record.')
    const patch = lifecyclePatch(memberLifecycleOptions(currentOrgRole(),currentUserId,employee),employee,kind,role)
    if (!patch) throw Error('This change is not permitted or is no longer applicable.')
    operationLock.current = true
    setBusy({id:employee.user_id,kind})
    setOperationNotice('')
    try {
      const res = await api.patch(`/api/organization/employees/${employee.user_id}`, patch)
      if (!res.success) throw Error(res.message || 'Could not update employee')
      if (res.data?.user_id === employee.user_id) {
        setEmployees(previous => previous.map(item => item.user_id === employee.user_id ? mergeLifecycleResult(item,res.data,patch) : item))
      }
      toast.success('Employee updated')
      if (!await fetchEmployees()) setOperationNotice('Employee updated, but the directory could not be refreshed. Retry loading before making another change.')
    } finally {
      operationLock.current = false
      setBusy(null)
    }
  }
  const resend = async (employee) => {
    const target = employees.find(item => item.user_id === employee.user_id)
    if (operationLock.current || !memberLifecycleOptions(currentOrgRole(),currentUserId,target).resend) return
    operationLock.current = true
    setBusy({id:employee.user_id,kind:'resend'})
    setOperationNotice('')
    try {
      const res = await api.post(`/api/organization/employees/${employee.user_id}/resend-invite`, {})
      if (!res.success) throw Error(res.message || 'Could not resend invitation')
      if (res.data?.devInvitationUrl) setDevLink(res.data.devInvitationUrl)
      if (res.warnings?.length) setOperationNotice('Invitation renewed, but email delivery could not be confirmed. '+res.warnings.join(' '))
      else toast.success('Invitation resent')
      if (!await fetchEmployees()) setOperationNotice(previous => [previous,'Invitation renewed, but the directory could not be refreshed. Retry loading.'].filter(Boolean).join(' '))
    } catch (err) {
      setOperationNotice(err.message || 'Could not resend invitation')
    } finally {
      operationLock.current = false
      setBusy(null)
    }
  }

  const copyDevLink = async () => {
    await navigator.clipboard.writeText(devLink)
    toast.success('Link copied')
  }

  if (!canManage) {
    return (
      <div className="team-workspace">
        <div className="py-8 max-w-xl">
          <ShieldCheck size={32} className="text-slate-300" />
          <h1 className="text-sidebar text-xl font-semibold mt-4">Administrator access required</h1>
          <p className="text-secondary text-sm mt-2">
            Only your organization's administrator can manage employees.
          </p>
        </div>
      </div>
    )
  }

  const counts = memberCounts(employees)
  const visibleMembers = filterMembers(employees, query, statusFilter)
  const hasFilters = query.trim() !== '' || statusFilter !== 'all'
  const resetFilters = () => {
    setQuery('')
    setStatusFilter('all')
    searchRef.current?.focus()
  }
  const accessLabel = (employee) => {
    if (employee.user_is_tenant_owner || employee.modules === null) return 'All modules'
    if (!employee.modules?.length) return 'Dashboard only'
    const labels = employee.modules.map(moduleLabel)
    return labels.length <= 2 ? labels.join(', ') : `${labels.slice(0, 2).join(', ')} +${labels.length - 2}`
  }

  return (
    <div className="team-workspace">
      {/* Page Header */}
      <div className="team-heading">
        <div>
          <h1 className="text-sidebar text-2xl font-bold tracking-tight">Team</h1>
          <p className="text-secondary text-sm font-medium mt-0.5">
            Manage people, permissions and team workload.
          </p>
        </div>
        <Button variant="primary" size="sm" className="gap-2 font-semibold" disabled={Boolean(busy)} onClick={() => setInviteOpen(true)}>
          <UserPlus size={16} /> Invite employee
        </Button>
      </div>

      <nav className="team-views" aria-label="Team views">
        <button type="button" aria-pressed={view === 'members'} onClick={() => setView('members')}>Members</button>
        <button type="button" aria-pressed={view === 'work'} onClick={() => setView('work')}>Work progress</button>
      </nav>
      <div className="team-content">
        {devLink && (
          <div className="mb-5 flex items-start gap-3 border-b border-border py-4">
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold tracking-[0.12em] text-vsph-core-blue">DEVELOPMENT INVITATION LINK</p>
              <code className="block text-xs break-all text-sidebar mt-1">{devLink}</code>
            </div>
            <button onClick={copyDevLink} className="p-2 rounded-lg text-slate-500 hover:text-vsph-core-blue" aria-label="Copy development invitation link" title="Copy link">
              <Copy size={16} />
            </button>
          </div>
        )}

        {view === 'work' && <section aria-label="Work progress" className="team-progress">
        {!work && <p role="status" className="team-message">Work metrics are unavailable or still loading.</p>}
        {work && (
          <div className="team-metrics">
            {[
              { label: 'Total tasks', value: work.total },
              { label: 'To do', value: work.byStatus?.TODO || 0 },
              { label: 'In progress', value: work.byStatus?.IN_PROGRESS || 0 },
              { label: 'Blocked', value: work.byStatus?.BLOCKED || 0 },
              { label: 'Overdue', value: work.overdue },
              { label: 'Avg progress', value: `${work.averageProgress}%` },
            ].map((tile) => (
              <div key={tile.label} className="team-metric">
                <p className="text-[10px] font-bold uppercase tracking-wider text-secondary">{tile.label}</p>
                <p className="text-xl font-bold text-sidebar mt-1">{tile.value}</p>
              </div>
            ))}
          </div>
        )}

        {work?.byUser?.length > 0 && (
          <div className="team-section">
            <div className="team-section-heading">
              <h2 className="text-sidebar text-lg font-semibold">Work progress</h2>
            </div>
            <div className="team-table-scroll" tabIndex={0} role="region" aria-label="Work progress table, scroll horizontally if needed">
              <table className="team-table team-work-table" aria-label="Work progress by person">
                <thead>
                  <tr className="team-table-head">
                    <th scope="col" className="px-5 py-3 font-semibold">Person</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Tasks</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Completed</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Overdue</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Average progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {work.byUser.map((row) => (
                    <tr key={row.user_id || 'unassigned'} className="hover:bg-vsph-light-blue/20">
                      <td className="px-5 py-3 font-semibold text-sidebar">{row.user_name}</td>
                      <td className="px-5 py-3 text-slate-600">{row.total}</td>
                      <td className="px-5 py-3 text-slate-600">{row.completed}</td>
                      <td className="px-5 py-3 text-slate-600">{row.overdue}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-28 rounded-full bg-slate-200 overflow-hidden">
                            <div className="h-full rounded-full bg-vsph-core-blue" style={{ width: `${row.averageProgress}%` }} />
                          </div>
                          <span className="text-xs font-semibold text-slate-600">{row.averageProgress}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        </section>}

        {operationNotice && <div className="team-operation-notice" role="alert"><span>{operationNotice}</span><button type="button" className="team-more" aria-label="Dismiss operation message" onClick={()=>setOperationNotice('')}><X size={16} aria-hidden="true"/></button></div>}
        {view === 'members' && <section aria-label="Members" className="team-section team-directory">
          <div className="team-section-heading">
            <h2 className="text-sidebar text-lg font-semibold">Employees</h2>
            
          </div>
          <div className="team-directory-toolbar">
            <div className="team-search">
              <label className="sr-only" htmlFor="team-member-search">Search by name or email</label>
              <Search size={16} aria-hidden="true" />
              <input id="team-member-search" ref={searchRef} type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name or email" autoComplete="off" />
              {query !== '' && <button type="button" className="team-clear-search" aria-label="Clear search" onClick={() => { setQuery(''); searchRef.current?.focus() }}><X size={16} aria-hidden="true" /></button>}
            </div>
            <div className="team-filter">
              <label className="sr-only" htmlFor="team-member-status">Member status</label>
              <select id="team-member-status" ref={statusRef} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                {[['all','All members'],['active','Active'],['invited','Invited'],['inactive','Inactive']].map(([value,label]) =>
                  <option key={value} value={value}>{label}{!loading && !directoryError ? ' (' + counts[value] + ')' : ''}</option>
                )}
              </select>
            </div>
            {hasFilters && <button type="button" className="team-link team-reset" onClick={resetFilters}>Clear filters</button>}
          </div>
          <div className="team-directory-summary">
            <p role="status" aria-live="polite" aria-atomic="true">{!loading && !directoryError ? (hasFilters ? visibleMembers.length + ' of ' + counts.all : counts.all) + (counts.all === 1 && !hasFilters ? ' member' : ' members') : ''}</p>
            {!loading && !directoryError && counts.invited > 0 && statusFilter !== 'invited' && <button type="button" className="team-link team-invite-review" onClick={() => { setQuery(''); setStatusFilter('invited'); statusRef.current?.focus() }}><Mail size={14} aria-hidden="true" /> Review {counts.invited} pending {counts.invited === 1 ? 'invitation' : 'invitations'}</button>}
          </div>

          <div className="team-table-scroll team-directory-table">
            <table role="table" className="team-table team-members-table" aria-label="Employee directory">
              <thead role="rowgroup">
                <tr role="row" className="team-table-head">
                  <th role="columnheader" scope="col" className="px-5 py-3 font-semibold">Employee</th>
                  <th role="columnheader" scope="col" className="px-5 py-3 font-semibold">Role</th>
                  <th role="columnheader" scope="col" className="px-5 py-3 font-semibold">Department</th>
                  <th role="columnheader" scope="col" className="px-5 py-3 font-semibold">Module access</th>
                  <th role="columnheader" scope="col" className="px-5 py-3 font-semibold">Status</th>
                  <th role="columnheader" scope="col" className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-border">
                {loading ? (
                  <tr role="row" className="team-directory-state">
                    <td role="cell" colSpan="6" className="py-14 text-center text-secondary">
                      <Loader2 size={24} className="animate-spin text-vsph-core-blue mx-auto mb-2" />
                      Loading employees...
                    </td>
                  </tr>
                ) : directoryError ? (
                  <tr role="row" className="team-directory-state"><td role="cell" colSpan="6" className="py-10 text-center"><p role="alert">{directoryError}</p><button type="button" className="team-link mt-2" onClick={fetchEmployees}>Retry</button></td></tr>
                ) : employees.length === 0 ? (
                  <tr role="row" className="team-directory-state">
                    <td role="cell" colSpan="6" className="py-14 text-center text-secondary">
                      <Mail size={24} className="text-slate-300 mx-auto mb-3" />
                      No employees yet. Invite your first team member.
                    </td>
                  </tr>
                ) : visibleMembers.length === 0 ? (
                  <tr role="row" className="team-directory-state"><td role="cell" colSpan="6" className="py-10 text-center">
                    <Search size={22} className="mx-auto mb-2 text-slate-500" aria-hidden="true" />
                    <p className="font-semibold text-sidebar">No matching members</p>
                    <p className="text-secondary mt-1">No employees match the current search and status filter.</p>
                    <button type="button" className="team-link mt-2" onClick={resetFilters}>Reset search and status</button>
                  </td></tr>
                ) : (
                  visibleMembers.map((employee) => {
                    const isSelf = employee.user_id === currentUserId
                    const pending = memberStatus(employee) === 'invited'
                    const options = memberLifecycleOptions(actorRole,currentUserId,employee)
                    return (
                      <tr role="row" key={employee.user_id} className="team-member-row">
                        <th role="rowheader" scope="row" className="team-identity px-5 py-4 font-normal text-left">
                          <div className="flex items-center gap-3">
                            <span className="w-9 h-9 rounded-full bg-vsph-light-blue/20 text-vsph-core-blue grid place-items-center font-bold text-xs shrink-0">
                              {initialsOf(employee.user_name || employee.user_email || 'U')}
                            </span>
                            <div className="min-w-0">
                              <span className="block font-semibold text-sidebar break-words">
                                {employee.user_name}
                                {employee.user_is_tenant_owner && (
                                  <span className="ml-2 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                                    <ShieldCheck size={11} /> Owner
                                  </span>
                                )}
                                {isSelf && <span className="ml-2 text-[10px] font-bold text-slate-400">YOU</span>}
                              </span>
                              <span className="block text-xs text-slate-600 break-all">{employee.user_email}</span>
                            </div>
                          </div>
                        </th>
                        <td role="cell" className="team-member-role px-5 py-4">
                          <span className="team-mobile-label" aria-hidden="true">Role</span>
                          <span className="text-xs font-medium text-sidebar">{roleLabel(employee)}</span>
                        </td>
                        <td role="cell" className="team-member-department px-5 py-4 text-slate-600 text-xs">
                          <span className="team-mobile-label" aria-hidden="true">Department</span>
                          <span>{employee.user_department?.replace(/_/g, ' ') || '—'}</span>
                        </td>
                        <td role="cell" className="team-member-access px-5 py-4">
                          <span className="team-mobile-label" aria-hidden="true">Module access</span>
                          <div className="flex flex-wrap items-center gap-x-2">
                            <span className="text-xs text-slate-600">{employee.user_role==='ADMIN' && employee.modules!==null && !employee.user_is_tenant_owner ? <><span className="block">All modules (admin)</span><span className="block">Stored: {accessLabel(employee)}</span></> : accessLabel(employee)}</span>
                            {mayManageEmployee(currentOrgRole(),employee) && (
                              <button
                                aria-label={'Manage access for '+employee.user_name}
                                disabled={Boolean(busy)}
                                onClick={() => setAccessFor(employee)}
                                className="team-link"
                              >
                                Manage access
                              </button>
                            )}
                          </div>
                        </td>
                        <td role="cell" className="team-member-status px-5 py-4">
                          <span className="team-mobile-label" aria-hidden="true">Status</span>
                          {pending ? (
                            <span className="team-status team-status-invited">
                              Invited
                            </span>
                          ) : employee.user_status ? (
                            <span className="team-status team-status-active">
                              Active
                            </span>
                          ) : (
                            <span className="team-status team-status-inactive">
                              Inactive
                            </span>
                          )}
                        </td>
                        <td role="cell" className="team-member-actions px-5 py-4">
                          <MemberActions employee={employee} options={options} busy={busy?.id===employee.user_id?busy.kind:null} disabled={Boolean(busy)} onEdit={openLifecycle} onResend={resend}/>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>}

        {view === 'members' && <p className="text-xs text-secondary mt-4">
          Employees only see this organization's CRM data, and only the modules you assign. Platform-level roles cannot be granted here.
        </p>}
      </div>

      {lifecycle && <MemberLifecycleDialog key={lifecycle.employee.user_id+':'+lifecycle.kind} employee={lifecycle.employee} kind={lifecycle.kind} options={memberLifecycleOptions(actorRole,currentUserId,lifecycle.employee)} onSubmit={updateEmployee} onClose={closeLifecycle}/>}
      {inviteOpen && (
        <InviteEmployeeModal isOpen onClose={() => setInviteOpen(false)} onSaved={fetchEmployees} />
      )}

      {accessFor && (
        <EmployeeAccessModal
          isOpen
          employee={accessFor}
          onClose={() => setAccessFor(null)}
          onSaved={applySavedAccess}
        />
      )}
    </div>
  )
}

export default Team

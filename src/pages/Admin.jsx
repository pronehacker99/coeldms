import React, { useMemo, useState } from 'react'
import { useApp } from '../store/store.jsx'
import { Icon, Chip, Avatar, PageHead, EmptyState, ConfirmModal, ROLE_LABELS, Banner } from '../components/ui.jsx'
import { fmtDate, lapDueDate, today, fmtHours, STAGES } from '../lib/rules.js'

const ASSIGNABLE_ROLES = ['Employee', 'OfficeHead', 'LDUnit', 'OVCAA_OVCFA', 'Chancellor', 'Admin']

export default function Admin() {
  const { data, account, activateAccount, setRole, toast } = useApp()
  const [tab, setTab] = useState('access')
  const [pendingRole, setPendingRole] = useState({})
  const [confirm, setConfirm] = useState(null) // { accountId, role }

  const empOf = (a) => data.employees.find((e) => e.id === a.employeeId)
  const unitOf = (e) => data.units.find((u) => u.id === e?.unitId)
  const pending = data.accounts.filter((a) => !a.active)
  const activeCount = data.accounts.filter((a) => a.active).length
  const inReview = data.applications.filter((a) => a.state === 'InReview')

  const compliance = useMemo(() => {
    const total = data.records.length
    if (!total) return 100
    const overdue = data.records.filter((r) => !r.lap && lapDueDate(r.completionDate) < today()).length
    return Math.round(((total - overdue) / total) * 100)
  }, [data.records])

  const deptStats = useMemo(() => data.units.map((u) => {
    const emps = data.employees.filter((e) => e.unitId === u.id)
    const ids = new Set(emps.map((e) => e.id))
    const idps = data.idps.filter((p) => ids.has(p.employeeId) && p.year === new Date().getFullYear())
    const apps = data.applications.filter((a) => ids.has(a.employeeId))
    const records = data.records.filter((r) => ids.has(r.employeeId))
    const hours = records.filter((r) => r.certificate?.state === 'Verified').reduce((s, r) => s + Number(r.hours), 0)
    const overdue = records.filter((r) => !r.lap && lapDueDate(r.completionDate) < today()).length
    return {
      unit: u, employees: emps.length,
      approvedIdps: idps.filter((p) => p.state === 'Approved').length,
      inReview: apps.filter((a) => a.state === 'InReview').length,
      hours, overdue,
    }
  }), [data])

  const maxHours = Math.max(1, ...deptStats.map((d) => d.hours))

  const doActivate = () => {
    if (!confirm) return
    const res = activateAccount(confirm.accountId, confirm.role)
    if (res.error) { toast('error', res.error); return }
    const emp = empOf(data.accounts.find((a) => a.id === confirm.accountId))
    toast('success', `${emp?.name} activated as ${ROLE_LABELS[confirm.role]}. A notification was sent.`)
  }

  const changeRole = (a, role) => {
    const res = setRole(a.id, role, role === 'OfficeHead' ? a.scopeUnitId || empOf(a)?.unitId : null)
    if (res.error) { toast('error', res.error); return }
    toast('success', `${empOf(a)?.name} is now ${ROLE_LABELS[role]}.`)
  }

  return (
    <div>
      <PageHead crumbs={[{ label: 'Administration' }]} title="OHRM Admin Portal"
        sub="Account activation, role assignment, and department L&D analytics. Approver permissions are granted only after OHRM verification (FR-004)." />

      <div className="grid grid-4 mb">
        <div className="stat enter enter-1" style={{ '--stat-accent': 'var(--warn)' }}>
          <span className="stat-label"><Icon name="clock" size={15} /> Pending activations</span>
          <div className="stat-value">{pending.length}</div>
          <p className="stat-foot">Registrations awaiting OHRM verification</p>
        </div>
        <div className="stat enter enter-2" style={{ '--stat-accent': 'var(--navy)' }}>
          <span className="stat-label"><Icon name="user" size={15} /> Active accounts</span>
          <div className="stat-value">{activeCount}</div>
          <p className="stat-foot">{data.accounts.length} registered in total</p>
        </div>
        <div className="stat enter enter-3" style={{ '--stat-accent': 'var(--info)' }}>
          <span className="stat-label"><Icon name="apps" size={15} /> Applications in review</span>
          <div className="stat-value">{inReview.length}</div>
          <p className="stat-foot">Across all five approval stages</p>
        </div>
        <div className="stat enter enter-4" style={{ '--stat-accent': compliance >= 80 ? 'var(--success)' : 'var(--danger)' }}>
          <span className="stat-label"><Icon name="checkCircle" size={15} /> LAP compliance</span>
          <div className="stat-value">{compliance}<small>%</small></div>
          <p className="stat-foot">Records with LAP submitted or not yet due</p>
        </div>
      </div>

      <div className="tabs mb" role="tablist">
        <button role="tab" aria-selected={tab === 'access'} className={tab === 'access' ? 'on' : ''} onClick={() => setTab('access')}>
          <Icon name="shield" size={16} /> User & role access
        </button>
        <button role="tab" aria-selected={tab === 'analytics'} className={tab === 'analytics' ? 'on' : ''} onClick={() => setTab('analytics')}>
          <Icon name="dashboard" size={16} /> Dept queues & analytics
        </button>
      </div>

      {tab === 'access' && (
        <div className="stack">
          <section className="card enter">
            <div className="card-title">
              <h2><Icon name="clock" size={18} /> Pending registrations</h2>
              {pending.length > 0 && <Chip status="Pending">{pending.length} awaiting activation</Chip>}
            </div>
            {pending.length === 0 && <EmptyState icon="checkCircle" title="No pending registrations" body="New employee sign-ups appear here for verification and activation." />}
            {pending.map((a) => {
              const emp = empOf(a)
              const role = pendingRole[a.id] || 'Employee'
              return (
                <div className="list-item" key={a.id}>
                  <Avatar employee={emp} size={42} />
                  <div className="li-body">
                    <b>{emp?.name}</b>
                    <small>{emp?.position} · {unitOf(emp)?.name} · {a.email}</small>
                    <small>Employee ID {emp?.code} · {emp?.employmentType}</small>
                  </div>
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <select value={role} onChange={(e) => setPendingRole({ ...pendingRole, [a.id]: e.target.value })} aria-label={`Role for ${emp?.name}`} style={{ width: 190 }}>
                      {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                    </select>
                    <button className="btn btn-primary btn-sm" onClick={() => setConfirm({ accountId: a.id, role })}>
                      <Icon name="check" size={15} /> Activate
                    </button>
                  </div>
                </div>
              )
            })}
          </section>

          <section className="card enter enter-2">
            <div className="card-title">
              <h2><Icon name="settings" size={18} /> Roles & access</h2>
              <span className="small muted">Changes apply immediately and are audit-logged</span>
            </div>
            <Banner tone="info" icon="info" title="Role scoping">
              Office Heads endorse only applications from their assigned office/department. L&D Unit, OVCAA/OVCFA, and Chancellor roles are university-wide.
            </Banner>
            <div className="table-wrap" style={{ border: 0, boxShadow: 'none', borderRadius: 0 }}>
              <table className="tbl">
                <thead>
                  <tr><th>Employee</th><th>MSU email</th><th>Office / department</th><th>Role</th><th>Scope</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {data.accounts.map((a) => {
                    const emp = empOf(a)
                    const self = a.id === account.id
                    return (
                      <tr key={a.id}>
                        <td>
                          <div className="row" style={{ gap: 9 }}>
                            <Avatar employee={emp} size={30} />
                            <div><b>{emp?.name}</b><br /><small className="muted">{emp?.position}</small></div>
                          </div>
                        </td>
                        <td className="muted">{a.email}</td>
                        <td>{unitOf(emp)?.short || unitOf(emp)?.name}</td>
                        <td>
                          <select value={a.role} disabled={self} onChange={(e) => changeRole(a, e.target.value)}
                            aria-label={`Role for ${emp?.name}`} title={self ? 'You cannot change your own role' : 'Assign role'} style={{ width: 175 }}>
                            {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                          </select>
                        </td>
                        <td>
                          {a.role === 'OfficeHead' ? (
                            <select value={a.scopeUnitId || ''} onChange={(e) => setRole(a.id, a.role, e.target.value)} aria-label={`Scope for ${emp?.name}`} style={{ width: 150 }}>
                              {data.units.map((u) => <option key={u.id} value={u.id}>{u.short || u.name}</option>)}
                            </select>
                          ) : <span className="muted">—</span>}
                        </td>
                        <td><Chip status={a.active ? 'Approved' : 'Pending'}>{a.active ? 'Active' : 'Pending'}</Chip></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'analytics' && (
        <div className="stack">
          <section className="card enter">
            <div className="card-title">
              <h2><Icon name="shield" size={18} /> Approval queue by stage</h2>
              <span className="small muted">Live routing across the five-stage route</span>
            </div>
            <div className="grid grid-4">
              {STAGES.slice(1).map((s) => {
                const n = inReview.filter((a) => a.stage === s.seq).length
                return (
                  <div className="stat" key={s.seq} style={{ '--stat-accent': 'var(--navy-bright)' }}>
                    <span className="stat-label">Stage {s.seq} · {s.label}</span>
                    <div className="stat-value">{n}</div>
                    <p className="stat-foot">{s.hint}</p>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="card enter enter-2">
            <div className="card-title">
              <h2><Icon name="building" size={18} /> Department analytics · CY {new Date().getFullYear()}</h2>
              <span className="small muted">Verified hours only — certificates must be verified by the L&D Unit</span>
            </div>
            <div className="table-wrap" style={{ border: 0, boxShadow: 'none', borderRadius: 0 }}>
              <table className="tbl">
                <thead>
                  <tr><th>Office / department</th><th>Employees</th><th>Approved IDPs</th><th>In review</th><th>Verified L&D hours</th><th>Overdue LAPs</th></tr>
                </thead>
                <tbody>
                  {deptStats.map((d) => (
                    <tr key={d.unit.id}>
                      <td><b>{d.unit.name}</b></td>
                      <td>{d.employees}</td>
                      <td>{d.approvedIdps}</td>
                      <td>{d.inReview > 0 ? <Chip status="InReview">{d.inReview}</Chip> : <span className="muted">0</span>}</td>
                      <td style={{ minWidth: 180 }}>
                        <div className="row" style={{ gap: 9 }}>
                          <span className="hours-meter" style={{ flex: 1, marginTop: 0 }}><i style={{ width: `${(d.hours / maxHours) * 100}%` }} /></span>
                          <b style={{ fontSize: 12.5 }}>{fmtHours(d.hours)}</b>
                        </div>
                      </td>
                      <td>{d.overdue > 0 ? <Chip status="Overdue">{d.overdue} overdue</Chip> : <Chip status="OnTime">Clear</Chip>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="small muted mt">Overdue = Learning Action Plan not submitted within 5 days of activity completion (FR-024). Last records update {fmtDate(today())}.</p>
          </section>
        </div>
      )}

      <ConfirmModal open={!!confirm} onClose={() => setConfirm(null)} onConfirm={doActivate}
        title="Activate this account?"
        confirmLabel="Activate account"
        body={confirm ? `${empOf(data.accounts.find((a) => a.id === confirm.accountId))?.name} will be able to sign in as ${ROLE_LABELS[confirm.role]}. A notification and email will be sent. Verify the employee's OHRM records before activating.` : ''} />
    </div>
  )
}
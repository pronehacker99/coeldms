import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../store/store.jsx'
import { Icon, Chip, Banner, Modal, Field, FileChip, EmptyState, PageHead, StageTracker, Avatar, ROLE_LABELS } from '../components/ui.jsx'
import { STAGES, ANNUAL_HOUR_TARGET, idpTotalHours, fmtDate, fmtDateTime, fmtRange, fmtHours, fmtPeso, LEVEL_LABELS } from '../lib/rules.js'

const STAGE_BY_ROLE = { OfficeHead: 2, LDUnit: 3, OVCAA_OVCFA: 4, Chancellor: 5 }

// ── Reviewer workspace (FR-013, FR-018, FR-020, FR-028 · Figures 5.6, 5.9) ────
export default function Review() {
  const { data, account, employee, canDecide, reviewIdp, verifyCertificate, toast } = useApp()
  const myStage = STAGE_BY_ROLE[account.role]
  const stageMeta = STAGES[myStage - 1]
  const isLD = account.role === 'LDUnit'
  const [tab, setTab] = useState('apps')
  const [idpReview, setIdpReview] = useState(null) // { id, decision }
  const [remarks, setRemarks] = useState('')

  const empOf = (id) => data.employees.find((e) => e.id === id)
  const unitOf = (e) => data.units.find((u) => u.id === e?.unitId)

  const queue = useMemo(() => data.applications.filter((a) => a.state === 'InReview' && a.stage === myStage && canDecide(a)), [data.applications, myStage, account])
  const decided = useMemo(() => data.applications.filter((a) => a.stages.some((s) => s.by === employee?.name && s.decision)), [data.applications, employee])
  const submittedIdps = useMemo(() => data.idps.filter((p) => p.state === 'Submitted'), [data.idps])
  const pendingCerts = useMemo(() => data.records.filter((r) => r.certificate && r.certificate.state !== 'Verified'), [data.records])
  const laps = useMemo(() => data.records.filter((r) => r.lap).sort((a, b) => b.lap.submittedAt.localeCompare(a.lap.submittedAt)), [data.records])

  const tabs = [
    ['apps', `Applications · Stage ${myStage}`, queue.length],
    ...(isLD ? [['idps', 'IDP reviews', submittedIdps.length], ['certs', 'Certificates', pendingCerts.length], ['laps', 'LAP monitor', laps.length]] : []),
    ['history', 'My decisions', decided.length],
  ]

  const idp = idpReview ? data.idps.find((p) => p.id === idpReview.id) : null
  const idpEmp = idp ? empOf(idp.employeeId) : null
  const doReview = () => {
    const res = reviewIdp(idp.id, idpReview.decision, remarks)
    if (res.error) { toast('error', res.error); return }
    toast('success', idpReview.decision === 'Approved'
      ? `${idpEmp?.name}'s ${idp.year} IDP approved — L&D applications unlocked.`
      : 'IDP returned with remarks. The employee was notified to revise and resubmit.')
    setIdpReview(null); setRemarks('')
  }

  const doVerify = (r) => {
    const res = verifyCertificate(r.id)
    if (res.error) { toast('error', res.error); return }
    toast('success', `Certificate verified — ${fmtHours(r.hours)} credited to ${empOf(r.employeeId)?.name}.`)
  }

  return (
    <div>
      <PageHead crumbs={[{ label: 'Review Queue' }]} title={`${ROLE_LABELS[account.role]} Workspace`}
        sub={account.role === 'OfficeHead'
          ? `Stage 2 unit endorsements for ${unitOf(employee)?.name}. You decide only on applications from your own office.`
          : `You decide at Stage ${myStage} of the five-stage route: ${stageMeta.hint}.`}
        actions={<Link className="btn btn-ghost" to="/calendar"><Icon name="calendar" size={16} /> Training calendar</Link>} />

      <div className="grid grid-3 mb">
        <div className="stat" style={{ '--stat-accent': 'var(--warn)' }}>
          <span className="stat-label"><Icon name="clock" size={15} /> Awaiting my decision</span>
          <div className="stat-value">{queue.length}</div>
          <div className="stat-foot">Stage {myStage} · {stageMeta.label}</div>
        </div>
        <div className="stat" style={{ '--stat-accent': 'var(--success)' }}>
          <span className="stat-label"><Icon name="checkCircle" size={15} /> Decided by me</span>
          <div className="stat-value">{decided.length}</div>
          <div className="stat-foot">Endorsements, approvals, and returns</div>
        </div>
        <div className="stat" style={{ '--stat-accent': isLD ? 'var(--gold-deep)' : 'var(--info)' }}>
          <span className="stat-label"><Icon name={isLD ? 'plan' : 'shield'} size={15} /> {isLD ? 'IDPs to review' : 'Route position'}</span>
          <div className="stat-value">{isLD ? submittedIdps.length : `${myStage} / 5`}</div>
          <div className="stat-foot">{isLD ? `${pendingCerts.length} certificates pending verification` : 'Applicant → Office Head → L&D → OVCAA → Chancellor'}</div>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {tabs.map(([k, label, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
            {label}{n > 0 && <span className="seg-count"> ({n})</span>}
          </button>
        ))}
      </div>

      {/* ── Application queue ── */}
      {tab === 'apps' && (
        queue.length === 0
          ? <EmptyState icon="checkCircle" title="Queue is clear" body={`No applications are waiting at Stage ${myStage} right now. You will be notified when one arrives.`} />
          : <div className="stack">
              {queue.map((a) => {
                const owner = empOf(a.employeeId)
                const idpOf = data.idps.find((p) => p.id === a.idpId)
                const comp = idpOf?.competencies.find((c) => c.id === a.competencyId)
                return (
                  <section key={a.id} className="card review-card enter">
                    <div className="row spread" style={{ alignItems: 'flex-start' }}>
                      <div className="row" style={{ flex: 1, minWidth: 240 }}>
                        <Avatar employee={owner} size={42} />
                        <div>
                          <div className="row">
                            <b style={{ color: 'var(--navy-ink)', fontSize: 15 }}>{a.ref}</b>
                            <Chip status="InReview">Stage {a.stage} of 5</Chip>
                          </div>
                          <p style={{ fontWeight: 600 }}>{a.title}</p>
                          <p className="small muted">{owner?.name} · {unitOf(owner)?.short} · {fmtRange(a.start, a.end)} · {fmtHours(a.hours)} · {fmtPeso(a.cost)}</p>
                          <p className="small muted">IDP gap: {comp ? `${comp.name} (${comp.current} → ${comp.target})` : '—'}</p>
                        </div>
                      </div>
                      <Link className="btn btn-primary" to={`/applications/${a.id}`}>
                        <Icon name="eye" size={16} /> Review & decide
                      </Link>
                    </div>
                    <div className="mt"><StageTracker app={a} compact /></div>
                  </section>
                )
              })}
            </div>
      )}

      {/* ── IDP reviews (L&D Unit, FR-013) ── */}
      {tab === 'idps' && isLD && (
        submittedIdps.length === 0
          ? <EmptyState icon="plan" title="No IDPs awaiting review" body="Submitted Individual Development Plans appear here for approval or return with remarks." />
          : <div className="stack">
              {submittedIdps.map((p) => {
                const owner = empOf(p.employeeId)
                return (
                  <section key={p.id} className="card review-card enter">
                    <div className="row spread" style={{ alignItems: 'flex-start' }}>
                      <div className="row" style={{ flex: 1, minWidth: 240 }}>
                        <Avatar employee={owner} size={42} />
                        <div>
                          <b style={{ color: 'var(--navy-ink)', fontSize: 15 }}>CY {p.year} IDP — {owner?.name}</b>
                          <p className="small muted">{owner?.position} · {unitOf(owner)?.name} · submitted {fmtDateTime(p.submittedAt)}</p>
                          <p className="small muted">{p.competencies.length} competencies · {fmtHours(idpTotalHours(p.competencies))} of {ANNUAL_HOUR_TARGET} h planned</p>
                        </div>
                      </div>
                      <div className="row">
                        <button className="btn btn-success btn-sm" onClick={() => { setIdpReview({ id: p.id, decision: 'Approved' }); setRemarks('') }}>
                          <Icon name="check" size={14} /> Approve
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => { setIdpReview({ id: p.id, decision: 'Returned' }); setRemarks('') }}>
                          <Icon name="undo" size={14} /> Return
                        </button>
                      </div>
                    </div>
                    <div className="table-wrap mt">
                      <table className="tbl">
                        <thead><tr><th>Competency</th><th>Category</th><th>Level</th><th>Intervention</th><th>Quarter</th><th>Hours</th></tr></thead>
                        <tbody>
                          {p.competencies.map((c) => (
                            <tr key={c.id}>
                              <td className="t-main">{c.name}</td>
                              <td><Chip status={c.category} dot={false} /></td>
                              <td>{c.current} → {c.target}</td>
                              <td>{c.intervention}</td>
                              <td>{c.quarter}</td>
                              <td>{fmtHours(c.hours)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )
              })}
            </div>
      )}

      {/* ── Certificate verification (L&D Unit, FR-028) ── */}
      {tab === 'certs' && isLD && (
        pendingCerts.length === 0
          ? <EmptyState icon="award" title="No certificates pending" body="Uploaded certificates appear here. Hours are credited to the employee only after you verify them." />
          : <div className="stack">
              {pendingCerts.map((r) => {
                const owner = empOf(r.employeeId)
                return (
                  <section key={r.id} className="card review-card enter">
                    <div className="row spread">
                      <div className="row" style={{ flex: 1, minWidth: 240 }}>
                        <Avatar employee={owner} size={42} />
                        <div>
                          <b style={{ color: 'var(--navy-ink)' }}>{r.title}</b>
                          <p className="small muted">{owner?.name} · completed {fmtDate(r.completionDate)} · {fmtHours(r.hours)} to credit</p>
                          <div className="row" style={{ marginTop: 6 }}>
                            <FileChip doc={r.certificate} />
                            <Chip status="Pending">Uploaded {fmtDate(r.certificate.uploadedAt.slice(0, 10))}</Chip>
                          </div>
                        </div>
                      </div>
                      <button className="btn btn-success" onClick={() => doVerify(r)}><Icon name="checkCircle" size={16} /> Verify certificate</button>
                    </div>
                  </section>
                )
              })}
            </div>
      )}

      {/* ── LAP monitor (L&D Unit, FR-029) ── */}
      {tab === 'laps' && isLD && (
        laps.length === 0
          ? <EmptyState icon="edit" title="No LAPs submitted yet" body="Learning Action Plans submitted by employees appear here with on-time / overdue compliance flags." />
          : <div className="stack">
              {laps.map((r) => {
                const owner = empOf(r.employeeId)
                return (
                  <section key={r.id} className="card enter">
                    <div className="row spread">
                      <div>
                        <b style={{ color: 'var(--navy-ink)' }}>{r.title}</b>
                        <p className="small muted">{owner?.name} · {unitOf(owner)?.short} · submitted {fmtDateTime(r.lap.submittedAt)} · due {fmtDate(r.lap.dueDate)}</p>
                      </div>
                      <Chip status={r.lap.state}>{r.lap.state === 'OnTime' ? 'On time' : 'Overdue (late)'}</Chip>
                    </div>
                    <p className="small mt" style={{ background: 'var(--overlay)', borderLeft: '3px solid var(--gold)', padding: '8px 12px', borderRadius: '0 8px 8px 0' }}>{r.lap.text}</p>
                  </section>
                )
              })}
            </div>
      )}

      {/* ── Decision history ── */}
      {tab === 'history' && (
        decided.length === 0
          ? <EmptyState icon="clock" title="No decisions yet" body="Applications you endorse, approve, or return are logged here with your remarks." />
          : <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Reference</th><th>Applicant</th><th>Activity</th><th>My decision</th><th>Current state</th><th></th></tr></thead>
                <tbody>
                  {decided.map((a) => {
                    const mine = a.stages.filter((s) => s.by === employee?.name && s.decision).slice(-1)[0]
                    return (
                      <tr key={a.id}>
                        <td className="t-main">{a.ref}</td>
                        <td>{empOf(a.employeeId)?.name}<span className="t-sub">{unitOf(empOf(a.employeeId))?.short}</span></td>
                        <td>{a.title}<span className="t-sub">{fmtRange(a.start, a.end)}</span></td>
                        <td>
                          <Chip status={mine.decision === 'Returned' ? 'Returned' : 'Approved'}>{mine.decision}</Chip>
                          <span className="t-sub">Stage {mine.seq} · {fmtDate(mine.at.slice(0, 10))}</span>
                        </td>
                        <td><Chip status={a.state}>{a.state === 'InReview' ? `Stage ${a.stage}/5` : a.state}</Chip></td>
                        <td><Link className="btn btn-ghost btn-sm" to={`/applications/${a.id}`}>Open</Link></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
      )}

      {/* ── IDP decision modal ── */}
      <Modal open={!!idp} onClose={() => setIdpReview(null)} wide
        title={`${idpReview?.decision === 'Approved' ? 'Approve' : 'Return'} CY ${idp?.year || ''} IDP — ${idpEmp?.name || ''}`}
        footer={<>
          <button className="btn btn-ghost" onClick={() => setIdpReview(null)}>Cancel</button>
          <button className={`btn ${idpReview?.decision === 'Approved' ? 'btn-success' : 'btn-danger'}`} onClick={doReview}
            disabled={idpReview?.decision === 'Returned' && !remarks.trim()}>
            <Icon name={idpReview?.decision === 'Approved' ? 'check' : 'undo'} size={15} />
            {idpReview?.decision === 'Approved' ? 'Approve IDP' : 'Return with remarks'}
          </button>
        </>}>
        {idp && (
          <>
            {idpReview.decision === 'Approved'
              ? <Banner tone="success" icon="checkCircle" title="Approving unlocks L&D applications for this employee." />
              : <Banner tone="warn" icon="undo" title="Remarks are required when returning an IDP (FR-013)." />}
            <p className="small muted mb"><b>Justification:</b> {idp.justification}</p>
            <div className="table-wrap mb">
              <table className="tbl">
                <thead><tr><th>Competency</th><th>Level</th><th>Intervention</th><th>Quarter</th><th>Hours</th></tr></thead>
                <tbody>
                  {idp.competencies.map((c) => (
                    <tr key={c.id}>
                      <td className="t-main">{c.name}<span className="t-sub">{c.category}</span></td>
                      <td>{c.current} ({LEVEL_LABELS[c.current]}) → {c.target} ({LEVEL_LABELS[c.target]})</td>
                      <td>{c.intervention}</td>
                      <td>{c.quarter}</td>
                      <td>{fmtHours(c.hours)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Field label={idpReview.decision === 'Approved' ? 'Remarks (optional)' : 'Remarks for the employee'} required={idpReview.decision === 'Returned'}
              hint={idpReview.decision === 'Returned' ? 'Explain exactly what must be revised before resubmission.' : 'Shown in the approval trail.'}>
              <textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)}
                placeholder={idpReview.decision === 'Approved' ? 'e.g., Aligned with IPCR gaps and the 40-hour target.' : 'e.g., Align each intervention with the identified IPCR gap and re-check planned hours…'} />
            </Field>
          </>
        )}
      </Modal>
    </div>
  )
}
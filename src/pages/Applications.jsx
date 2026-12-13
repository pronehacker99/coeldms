import React, { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../store/store.jsx'
import { Icon, Chip, Banner, EmptyState, Field, FileChip, Modal, PageHead, StageTracker, ConfirmModal } from '../components/ui.jsx'
import { MODALITIES, fmtDate, fmtDateTime, fmtRange, fmtHours, fmtPeso, fileIssue } from '../lib/rules.js'

const STATE_LABEL = { Draft: 'Draft', InReview: 'In Review', Approved: 'Approved', Returned: 'Returned', Withdrawn: 'Withdrawn' }

// ── Application tracker list (FR-019) ─────────────────────────────────────────
export function AppList() {
  const { my } = useApp()
  const [year, setYear] = useState('All')
  const [status, setStatus] = useState('All')
  const years = [...new Set(my.apps.map((a) => a.idpId && my.idps.find((p) => p.id === a.idpId)?.year).filter(Boolean))].sort((a, b) => b - a)
  const yearOf = (a) => my.idps.find((p) => p.id === a.idpId)?.year
  const rows = my.apps
    .filter((a) => year === 'All' || yearOf(a) === Number(year))
    .filter((a) => status === 'All' || a.state === status)
    .sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''))
  const count = (s) => my.apps.filter((a) => a.state === s).length

  return (
    <div>
      <PageHead crumbs={[{ label: 'My Applications' }]} title="My L&D Applications"
        sub="Every request routes through five stages: Applicant → Office Head → OHRM L&D Unit → OVCAA/OVCFA → Chancellor."
        actions={<Link className="btn btn-primary" to="/apply"><Icon name="plus" size={16} /> New application</Link>} />

      <div className="grid grid-4 mb">
        {[['InReview', 'In review', 'var(--warn)'], ['Returned', 'Returned', 'var(--danger)'], ['Approved', 'Approved', 'var(--success)'], ['Draft', 'Drafts', 'var(--muted)']].map(([s, label, color]) => (
          <button key={s} className="stat" style={{ '--stat-accent': color, cursor: 'pointer', textAlign: 'left', border: status === s ? '1.5px solid var(--navy)' : undefined }} onClick={() => setStatus(status === s ? 'All' : s)}>
            <span className="stat-label">{label}</span>
            <div className="stat-value">{count(s)}</div>
          </button>
        ))}
      </div>

      <div className="row mb">
        <div className="seg" role="group" aria-label="Filter by year">
          {['All', ...years].map((y) => <button key={y} className={year === String(y) ? 'on' : ''} onClick={() => setYear(String(y))}>{y}</button>)}
        </div>
        <div className="seg" role="group" aria-label="Filter by status">
          {['All', 'Draft', 'InReview', 'Returned', 'Approved', 'Withdrawn'].map((s) => (
            <button key={s} className={status === s ? 'on' : ''} onClick={() => setStatus(s)}>{STATE_LABEL[s] || s}</button>
          ))}
        </div>
      </div>

      {rows.length === 0 && (
        <EmptyState icon="send" title="No applications match"
          body="Apply for an L&D activity linked to your approved IDP to start the approval route."
          action={<Link className="btn btn-primary" to="/apply">Apply for L&D</Link>} />
      )}

      <div className="stack">
        {rows.map((a) => (
          <div key={a.id} className="card enter">
            <div className="row spread" style={{ alignItems: 'flex-start' }}>
              <div style={{ minWidth: 220, flex: 1 }}>
                <div className="row">
                  <b style={{ color: 'var(--navy-ink)', fontSize: 15.5 }}>{a.ref || 'Draft application'}</b>
                  <Chip status={a.state}>{a.state === 'InReview' ? `In Review · Stage ${a.stage}/5` : STATE_LABEL[a.state]}</Chip>
                </div>
                <p style={{ fontWeight: 600, marginTop: 3 }}>{a.title}</p>
                <p className="small muted">{fmtRange(a.start, a.end)} · {fmtHours(a.hours)} · {a.modality} · {fmtPeso(a.cost)}</p>
              </div>
              <div className="row">
                {a.state === 'Draft' && <Link className="btn btn-gold btn-sm" to={`/apply?draft=${a.id}`}><Icon name="edit" size={14} /> Resume draft</Link>}
                {a.state === 'Returned' && <Link className="btn btn-danger btn-sm" to={`/applications/${a.id}`}><Icon name="undo" size={14} /> Revise</Link>}
                {a.state === 'Approved' && <Link className="btn btn-ghost btn-sm" to={`/permit/${a.id}`}><Icon name="award" size={14} /> Permit</Link>}
                <Link className="btn btn-ghost btn-sm" to={`/applications/${a.id}`}>Details <Icon name="chevR" size={14} /></Link>
              </div>
            </div>
            {a.state !== 'Draft' && <div className="mt"><StageTracker app={a} /></div>}
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Application detail (FR-018 … FR-023) ──────────────────────────────────────
export function AppDetail() {
  const { id } = useParams()
  const { data, account, employee, my, canDecide, decideApplication, reviseApplication, withdrawApplication, toast } = useApp()
  const navigate = useNavigate()
  const app = data.applications.find((a) => a.id === id)
  const isOwner = app && app.employeeId === employee?.id
  const [decision, setDecision] = useState(null) // 'endorse' | 'return'
  const [remarks, setRemarks] = useState('')
  const [reviseOpen, setReviseOpen] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)

  if (!app || (!isOwner && account.role === 'Employee')) {
    return <EmptyState icon="lock" title="Application not found" body="This application does not exist or belongs to another employee." action={<Link className="btn btn-primary" to="/applications">My Applications</Link>} />
  }

  const owner = data.employees.find((e) => e.id === app.employeeId)
  const unit = data.units.find((u) => u.id === owner?.unitId)
  const idp = data.idps.find((p) => p.id === app.idpId)
  const comp = idp?.competencies.find((c) => c.id === app.competencyId)
  const permit = data.permits.find((p) => p.applicationId === app.id)
  const returningStage = app.stages.find((s) => s.decision === 'Returned')
  const mayDecide = canDecide(app)

  const decide = () => {
    const res = decideApplication(app.id, decision === 'return' ? 'Returned' : app.stage === 5 ? 'Approved' : 'Endorsed', remarks)
    if (res.error) { toast('error', res.error); return }
    toast('success', decision === 'return' ? 'Application returned with remarks.' : app.stage === 5 ? 'Final approval granted — the L&D permit has been issued.' : 'Endorsed. The application advanced to the next stage.')
    setDecision(null); setRemarks('')
  }

  return (
    <div>
      <PageHead
        crumbs={[
          ...(isOwner ? [{ label: 'My Applications', to: '/applications' }] : [{ label: 'Review Queue', to: '/review' }]),
          { label: app.ref || 'Draft' },
        ]}
        title={app.title}
        sub={`${app.ref || 'Draft'} · ${owner?.name} · ${unit?.name || ''}`}
        actions={<>
          {isOwner && app.state === 'Returned' && <button className="btn btn-primary" onClick={() => setReviseOpen(true)}><Icon name="undo" size={16} /> Revise & resubmit</button>}
          {isOwner && ['InReview', 'Returned'].includes(app.state) && <button className="btn btn-ghost" onClick={() => setWithdrawOpen(true)}><Icon name="trash" size={16} /> Withdraw</button>}
          {permit && isOwner && <Link className="btn btn-gold" to={`/permit/${app.id}`}><Icon name="award" size={16} /> View permit</Link>}
        </>} />

      <div className="row mb">
        <Chip status={app.state}>{app.state === 'InReview' ? `In Review · Stage ${app.stage} of 5` : STATE_LABEL[app.state]}</Chip>
        {app.submittedAt && <span className="small muted">Submitted {fmtDateTime(app.submittedAt)}</span>}
      </div>

      {app.state === 'Returned' && returningStage && (
        <Banner tone="danger" icon="undo" title={`Returned at Stage ${returningStage.seq} · ${returningStage.label}${returningStage.by ? ` — ${returningStage.by}` : ''}`}
          action={isOwner ? <button className="btn btn-danger btn-sm" onClick={() => setReviseOpen(true)}>Revise & resubmit</button> : null}>
          {returningStage.remarks}
        </Banner>
      )}
      {app.state === 'Withdrawn' && <Banner tone="warn" icon="trash" title="This application was withdrawn.">Reserved IDP hours were released; no further approval actions are possible.</Banner>}
      {app.state === 'Approved' && permit && (
        <Banner tone="success" icon="award" title={`Fully approved — Authority to Attend ${permit.no} issued.`}
          action={isOwner ? <Link className="btn btn-success btn-sm" to={`/permit/${app.id}`}>Open permit</Link> : null}>
          Post-training LAP and certificate are due {fmtDate(permit.dueDate)}.
        </Banner>
      )}

      <section className="card mb enter">
        <div className="card-title"><h2><Icon name="shield" size={17} /> Five-stage approval route</h2></div>
        <StageTracker app={app} />
      </section>

      <div className="grid grid-2">
        <section className="card enter enter-1">
          <div className="card-title"><h2><Icon name="file" size={17} /> Application details</h2></div>
          <dl className="kv">
            <dt>Competency gap</dt><dd>{comp ? `${comp.name} (${comp.category}, ${comp.current} → ${comp.target})` : '—'}</dd>
            <dt>IDP</dt><dd>{idp ? `CY ${idp.year} · ${idp.state}` : '—'}</dd>
            <dt>Type / modality</dt><dd>{app.type} · {app.modality}</dd>
            <dt>Provider</dt><dd>{app.provider}</dd>
            <dt>Schedule</dt><dd>{fmtRange(app.start, app.end)}</dd>
            <dt>Hours</dt><dd>{fmtHours(app.hours)}</dd>
            <dt>Funding</dt><dd>{app.funding}</dd>
            <dt>Estimated cost</dt><dd>{fmtPeso(app.cost)}</dd>
            <dt>Document</dt><dd>{app.doc ? <FileChip doc={app.doc} /> : <span className="muted">None attached</span>}</dd>
          </dl>
          <div className="form-section">
            <p className="field-label">Expected outcomes</p>
            <p className="small mt" style={{ marginTop: 6 }}>{app.outcomes}</p>
          </div>
          {app.response && (
            <div className="form-section">
              <p className="field-label">Applicant response to remarks</p>
              <p className="small mt" style={{ marginTop: 6 }}>{app.response}</p>
            </div>
          )}
        </section>

        <section className="card enter enter-2">
          <div className="card-title"><h2><Icon name="clock" size={17} /> Endorsement log</h2></div>
          <ul className="trail">
            {app.stages.filter((s) => s.decision).map((s) => (
              <li key={s.seq}>
                <b>Stage {s.seq} · {s.label} — {s.decision}</b>
                <small>{s.by} · {fmtDateTime(s.at)}</small>
                {s.remarks && <p className="trail-remarks">{s.remarks}</p>}
              </li>
            ))}
            {(app.revisions || []).map((r, i) => (
              <li key={'rev' + i}>
                <b>Revised & resubmitted to Stage {r.stage}</b>
                <small>{r.by} · {fmtDateTime(r.at)}</small>
                <p className="trail-remarks">Response: {r.response}</p>
              </li>
            ))}
            {app.state === 'Withdrawn' && (
              <li><b>Withdrawn by applicant</b><small>{fmtDateTime(app.withdrawnAt)}</small></li>
            )}
            {app.stages.every((s) => !s.decision) && !app.withdrawnAt && <p className="small muted">No decisions recorded yet — this is still a draft.</p>}
          </ul>
          {app.state === 'InReview' && <p className="small muted mt"><Icon name="clock" size={14} /> Awaiting {app.stages[app.stage - 1].label} (Stage {app.stage}).</p>}
        </section>
      </div>

      {/* Approver decision panel (FR-018) */}
      {mayDecide && (
        <section className="card mt review-card enter">
          <div className="card-title"><h2><Icon name="shield" size={17} /> Your decision — Stage {app.stage} ({app.stages[app.stage - 1].label})</h2></div>
          <p className="small muted mb">Review the details and IDP alignment above. A return requires remarks; your decision is recorded with your name and time.</p>
          <div className="row">
            <button className="btn btn-success" onClick={() => { setDecision('endorse'); setRemarks('') }}>
              <Icon name="check" size={16} /> {app.stage === 5 ? 'Approve (final)' : 'Endorse to next stage'}
            </button>
            <button className="btn btn-danger" onClick={() => { setDecision('return'); setRemarks('') }}>
              <Icon name="undo" size={16} /> Return with remarks
            </button>
          </div>
        </section>
      )}

      <Modal open={!!decision} onClose={() => setDecision(null)}
        title={decision === 'return' ? `Return to applicant — Stage ${app.stage}` : app.stage === 5 ? 'Grant final approval' : `Endorse to Stage ${app.stage + 1}`}
        footer={<>
          <button className="btn btn-ghost" onClick={() => setDecision(null)}>Cancel</button>
          <button className={`btn ${decision === 'return' ? 'btn-danger' : 'btn-success'}`}
            disabled={decision === 'return' && !remarks.trim()} onClick={decide}>
            {decision === 'return' ? 'Return application' : app.stage === 5 ? 'Approve & issue permit' : 'Record endorsement'}
          </button>
        </>}>
        <Field label={decision === 'return' ? 'Remarks (required)' : 'Remarks (optional)'} required={decision === 'return'}
          hint={decision === 'return' ? 'The applicant must address these remarks when resubmitting.' : 'Recorded in the endorsement log.'}>
          <textarea rows={4} value={remarks} onChange={(e) => setRemarks(e.target.value)}
            placeholder={decision === 'return' ? 'Please attach… / adjust…' : 'Endorsed. Supports the unit’s L&D priorities.'} />
        </Field>
        {decision === 'endorse' && app.stage === 5 && (
          <p className="small mt" style={{ color: 'var(--success)' }}>
            <Icon name="award" size={15} /> Final approval automatically issues the Official L&D Authority to Attend with a unique permit number and authenticity code.
          </p>
        )}
      </Modal>

      {reviseOpen && <ReviseModal app={app} onClose={() => setReviseOpen(false)} />}

      <ConfirmModal open={withdrawOpen} onClose={() => setWithdrawOpen(false)} danger
        title="Withdraw this application?" confirmLabel="Withdraw application"
        body={`${app.ref} will be set to Withdrawn, ${app.hours} h will be released back to your IDP allocation, and no further approval actions can be taken. This is recorded in the log.`}
        onConfirm={() => { withdrawApplication(app.id); toast('success', `${app.ref} withdrawn. ${app.hours} h released to your IDP.`) }} />
    </div>
  )
}

// ── Revise & resubmit (FR-020, Figure 5.11) ───────────────────────────────────
function ReviseModal({ app, onClose }) {
  const { reviseApplication, toast } = useApp()
  const [form, setForm] = useState({ start: app.start, end: app.end, hours: app.hours, modality: app.modality, cost: app.cost, doc: app.doc })
  const [response, setResponse] = useState('')
  const [errors, setErrors] = useState({})
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const onFile = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const issue = fileIssue(f)
    if (issue) { toast('error', issue); return }
    setForm({ ...form, doc: { name: f.name, size: f.size, type: f.type } })
  }

  const submit = () => {
    const res = reviseApplication(app.id, {
      start: form.start, end: form.end, hours: Number(form.hours) || '', modality: form.modality,
      cost: form.cost === '' ? '' : Number(form.cost), doc: form.doc,
    }, response)
    if (res.error) { toast('error', res.error); return }
    if (res.errors) { setErrors(res.errors); toast('error', 'Please correct the highlighted fields.'); return }
    toast('success', `${app.ref} revised and resubmitted to Stage ${app.stage}.`)
    onClose()
  }

  return (
    <Modal open onClose={onClose} title={`Revise & resubmit ${app.ref}`} wide
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={submit}><Icon name="send" size={16} /> Resubmit to Stage {app.stage}</button>
      </>}>
      <Banner tone="warn" icon="undo" title="Approver remarks to address">
        {app.stages.find((s) => s.decision === 'Returned')?.remarks}
      </Banner>
      <div className="form-grid">
        <Field label="Start date" required error={errors.start}><input type="date" value={form.start} onChange={set('start')} /></Field>
        <Field label="End date" required error={errors.end}><input type="date" value={form.end} onChange={set('end')} /></Field>
        <Field label="Hours" required error={errors.hours}><input type="number" min="1" step="0.5" value={form.hours} onChange={set('hours')} /></Field>
        <Field label="Modality" required error={errors.modality}>
          <select value={form.modality} onChange={set('modality')}>{MODALITIES.map((m) => <option key={m}>{m}</option>)}</select>
        </Field>
        <Field label="Estimated cost (PHP)" required error={errors.cost}><input type="number" min="0" step="0.01" value={form.cost} onChange={set('cost')} /></Field>
        <Field label="Supporting document" required error={errors.doc} hint="Replace if the reviewer asked for a different file">
          {form.doc ? <FileChip doc={form.doc} onRemove={() => setForm({ ...form, doc: null })} /> : (
            <label className="upload-zone"><Icon name="upload" size={20} /><span><b>Attach</b> PDF, JPG, or PNG</span><input type="file" accept=".pdf,.jpg,.jpeg,.png" hidden onChange={onFile} /></label>
          )}
        </Field>
        <Field label="Response to the approver’s remarks" required error={errors.response} className="span-2">
          <textarea rows={3} value={response} onChange={(e) => setResponse(e.target.value)} placeholder="I have attached the official invitation and moved the schedule to…" />
        </Field>
      </div>
    </Modal>
  )
}
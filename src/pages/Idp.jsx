import React, { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../store/store.jsx'
import { Icon, Chip, Banner, EmptyState, Field, LevelBar, PageHead, ConfirmModal } from '../components/ui.jsx'
import {
  CATEGORIES, QUARTERS, LEVELS, LEVEL_LABELS, ANNUAL_HOUR_TARGET, MAX_COMPETENCIES,
  idpTotalHours, idpErrors, idpRowIssues, fmtDate, fmtDateTime, fmtHours, fmtRange,
} from '../lib/rules.js'

const blankRow = (year) => ({
  id: 'c' + Math.random().toString(36).slice(2, 8), name: '', category: '', current: '', target: '',
  intervention: '', quarter: '', hours: '',
})

// ── My IDP list (FR-010, FR-012) ──────────────────────────────────────────────
export function IdpList() {
  const { my } = useApp()
  const [year, setYear] = useState('All')
  const [status, setStatus] = useState('All')
  const years = [...new Set(my.idps.map((p) => p.year))].sort((a, b) => b - a)
  const rows = my.idps
    .filter((p) => year === 'All' || p.year === Number(year))
    .filter((p) => status === 'All' || p.state === status)
    .sort((a, b) => b.year - a.year)
  const currentYear = new Date().getFullYear()
  const hasCurrent = my.idps.some((p) => p.year === currentYear)

  return (
    <div>
      <PageHead crumbs={[{ label: 'My IDP' }]} title="My Individual Development Plan"
        sub="One plan per year, built from your IPCR competency gaps — up to five priority competencies against the 40-hour annual L&D target."
        actions={!hasCurrent && <Link className="btn btn-primary" to="/idp/new"><Icon name="plus" size={16} /> Create {currentYear} IDP</Link>} />

      <div className="row mb">
        <div className="seg" role="group" aria-label="Filter by year">
          {['All', ...years].map((y) => <button key={y} className={year === String(y) ? 'on' : ''} onClick={() => setYear(String(y))}>{y}</button>)}
        </div>
        <div className="seg" role="group" aria-label="Filter by status">
          {['All', 'Draft', 'Submitted', 'Returned', 'Approved'].map((s) => <button key={s} className={status === s ? 'on' : ''} onClick={() => setStatus(s)}>{s}</button>)}
        </div>
      </div>

      {rows.length === 0 && (
        <EmptyState icon="plan" title={my.idps.length === 0 ? 'No IDP on file yet' : 'No plans match these filters'}
          body={my.idps.length === 0
            ? 'Your Individual Development Plan turns externally identified competency gaps (IPCR) into an approved annual plan. Create your first IDP to unlock L&D applications.'
            : 'Try a different year or status filter.'}
          action={my.idps.length === 0 ? <Link className="btn btn-primary" to="/idp/new"><Icon name="plus" size={16} /> Create my IDP</Link> : null} />
      )}

      <div className="stack">
        {rows.map((p) => (
          <Link to={`/idp/${p.id}`} key={p.id} className="card enter" style={{ color: 'inherit', display: 'block' }}>
            <div className="row spread">
              <div className="row">
                <span className="empty-icon" style={{ width: 46, height: 46 }}><Icon name="plan" size={22} /></span>
                <div>
                  <h2>CY {p.year} Individual Development Plan</h2>
                  <p className="small muted">{p.competencies.length} competencies · {fmtHours(idpTotalHours(p.competencies))} planned · {p.submittedAt ? `submitted ${fmtDate(p.submittedAt.slice(0, 10))}` : 'not yet submitted'}</p>
                </div>
              </div>
              <div className="row">
                <Chip status={p.state} />
                <Icon name="chevR" size={18} className="muted" />
              </div>
            </div>
            {p.state === 'Returned' && p.remarks && (
              <p className="small mt" style={{ color: 'var(--danger)', background: 'var(--danger-bg)', padding: '8px 12px', borderRadius: 8 }}>
                <b>Reviewer remarks:</b> {p.remarks}
              </p>
            )}
          </Link>
        ))}
      </div>
    </div>
  )
}

// ── Create / edit IDP (FR-009, FR-010, FR-011, FR-014) ────────────────────────
export function IdpForm() {
  const { id } = useParams()
  const { my, saveIdp, submitIdp, toast } = useApp()
  const navigate = useNavigate()
  const existing = id ? my.idps.find((p) => p.id === id) : null
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(existing?.year || currentYear)
  const [justification, setJustification] = useState(existing?.justification || '')
  const [rows, setRows] = useState(existing?.competencies?.length ? existing.competencies.map((c) => ({ ...c })) : [blankRow()])
  const [attempted, setAttempted] = useState(false)
  const [confirmSubmit, setConfirmSubmit] = useState(false)

  if (id && (!existing || !['Draft', 'Returned'].includes(existing.state))) {
    return <EmptyState icon="lock" title="This plan can no longer be edited"
      body="Submitted and approved IDPs are read-only. A returned IDP can be revised from its detail page."
      action={<Link className="btn btn-primary" to={`/idp/${id}`}>Back to IDP</Link>} />
  }
  if (!id && my.idps.some((p) => p.year === Number(year))) {
    const dup = my.idps.find((p) => p.year === Number(year))
    return <EmptyState icon="alert" title={`A ${year} IDP already exists`}
      body="Only one IDP per employee per year is allowed. Open the existing plan to view or continue it."
      action={<Link className="btn btn-primary" to={`/idp/${dup.id}`}>Open {year} IDP</Link>} />
  }

  const isResubmit = existing?.state === 'Returned'
  const plan = { competencies: rows, justification }
  const errs = idpErrors(plan, { forSubmit: true })
  const total = idpTotalHours(rows)
  const setRow = (i, k, v) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)))
  const rowErr = (i, k) => (attempted ? errs.rows[i]?.[k] : undefined)

  const persist = () => saveIdp({ id: existing?.id, year: Number(year), justification, competencies: rows.map((r) => ({ ...r, current: Number(r.current) || '', target: Number(r.target) || '', hours: Number(r.hours) || '' })) })

  const saveDraft = () => {
    const newId = persist()
    toast('success', 'IDP draft saved. You can reopen and edit it anytime before submission.')
    navigate(`/idp/${newId}`)
  }

  const doSubmit = () => {
    setAttempted(true)
    const clean = rows.map((r) => ({ ...r, current: Number(r.current) || '', target: Number(r.target) || '', hours: Number(r.hours) || '' }))
    const check = idpErrors({ competencies: clean, justification }, { forSubmit: true })
    const bad = check.plan || check.hours || check.justification || check.rows.some((r) => Object.keys(r).length)
    if (bad) { toast('error', 'The plan has missing or invalid items — they are highlighted below.'); return }
    const newId = persist()
    const res = submitIdp(newId, { justification, competencies: clean })
    if (res.errors) { toast('error', 'Submission blocked — please review the plan.'); return }
    toast('success', isResubmit ? 'IDP revised and resubmitted to the OHRM L&D Unit.' : 'IDP submitted to the OHRM L&D Unit for review.')
    navigate(`/idp/${newId}`)
  }

  const checklist = [
    [rows.length >= 1 && rows.length <= MAX_COMPETENCIES, `1–${MAX_COMPETENCIES} priority competencies (${rows.length} added)`],
    [errs.rows.every((r) => !Object.keys(r).length), 'Every row complete, target level above current'],
    [total > 0 && total <= ANNUAL_HOUR_TARGET, `Planned hours within the ${ANNUAL_HOUR_TARGET}-hour target (${total} h)`],
    [!!justification.trim(), 'Development justification written'],
  ]

  return (
    <div>
      <PageHead crumbs={[{ label: 'My IDP', to: '/idp' }, { label: existing ? 'Edit' : 'Create' }]}
        title={isResubmit ? `Revise & resubmit ${year} IDP` : existing ? `Edit ${year} IDP draft` : 'Create my Individual Development Plan'}
        sub={isResubmit ? 'Address the reviewer’s remarks, then resubmit. The original remarks stay visible in the approval trail.' : 'List your priority competency gaps from the IPCR results, the planned intervention for each, and the hours against your 40-hour annual target.'} />

      {isResubmit && existing.remarks && (
        <Banner tone="danger" icon="undo" title="OHRM L&D Unit remarks">{existing.remarks}</Banner>
      )}

      <div className="grid" style={{ gridTemplateColumns: '1fr 300px', alignItems: 'start' }}>
        <div className="card">
          <div className="form-section">
            <div className="form-grid">
              <Field label="Target year" required hint="One IDP per year">
                <select value={year} onChange={(e) => setYear(e.target.value)} disabled={!!existing}>
                  {[currentYear, currentYear + 1].map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </Field>
            </div>
          </div>

          <div className="form-section">
            <div className="row spread mb">
              <legend style={{ margin: 0 }}>Priority competencies</legend>
              <button className="btn btn-ghost btn-sm" disabled={rows.length >= MAX_COMPETENCIES}
                onClick={() => setRows([...rows, blankRow()])}>
                <Icon name="plus" size={15} /> Add competency ({rows.length}/{MAX_COMPETENCIES})
              </button>
            </div>
            {attempted && errs.plan && <Banner tone="danger" icon="alert" title={errs.plan} />}
            <div className="stack" style={{ gap: 11 }}>
              {rows.map((r, i) => (
                <div className="competency-row" key={r.id}>
                  <Field label={`Competency ${i + 1}`} required error={rowErr(i, 'name')} className="span-2">
                    <input value={r.name} onChange={(e) => setRow(i, 'name', e.target.value)} placeholder="e.g., Records Digitization" />
                  </Field>
                  <Field label="Category" required error={rowErr(i, 'category')}>
                    <select value={r.category} onChange={(e) => setRow(i, 'category', e.target.value)}>
                      <option value="">Select…</option>
                      {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </Field>
                  <Field label="Current lvl" required error={rowErr(i, 'current')}>
                    <select value={r.current} onChange={(e) => setRow(i, 'current', e.target.value)}>
                      <option value="">–</option>
                      {LEVELS.map((l) => <option key={l} value={l}>{l} · {LEVEL_LABELS[l]}</option>)}
                    </select>
                  </Field>
                  <Field label="Target lvl" required error={rowErr(i, 'target')}>
                    <select value={r.target} onChange={(e) => setRow(i, 'target', e.target.value)}>
                      <option value="">–</option>
                      {LEVELS.map((l) => <option key={l} value={l}>{l} · {LEVEL_LABELS[l]}</option>)}
                    </select>
                  </Field>
                  <Field label="Planned L&D intervention" required error={rowErr(i, 'intervention')} className="span-2">
                    <input value={r.intervention} onChange={(e) => setRow(i, 'intervention', e.target.value)} placeholder="Training / seminar / workshop title" />
                  </Field>
                  <Field label="Quarter" required error={rowErr(i, 'quarter')}>
                    <select value={r.quarter} onChange={(e) => setRow(i, 'quarter', e.target.value)}>
                      <option value="">–</option>
                      {QUARTERS.map((q) => <option key={q} value={q}>{q} {year}</option>)}
                    </select>
                  </Field>
                  <Field label="Hours" required error={rowErr(i, 'hours')}>
                    <input type="number" min="1" max="40" step="0.5" value={r.hours} onChange={(e) => setRow(i, 'hours', e.target.value)} />
                  </Field>
                  <button className="icon-btn" style={{ marginTop: 22 }} aria-label={`Remove competency ${i + 1}`}
                    disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                    <Icon name="trash" size={17} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="form-section">
            <Field label="Development justification" required error={attempted ? errs.justification : undefined}
              hint="Explain how these gaps were identified (IPCR) and how the plan supports your duties.">
              <textarea rows={4} value={justification} onChange={(e) => setJustification(e.target.value)}
                placeholder="My 2025 IPCR competency assessment flagged gaps in…" />
            </Field>
          </div>

          <div className="row mt" style={{ justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost" onClick={saveDraft}><Icon name="file" size={16} /> Save as draft</button>
            <button className="btn btn-primary" onClick={() => { setAttempted(true); const bad = errs.plan || errs.hours || errs.justification || errs.rows.some((r) => Object.keys(r).length); if (bad) { toast('error', 'The plan has missing or invalid items — they are highlighted.'); return } setConfirmSubmit(true) }}>
              <Icon name="send" size={16} /> {isResubmit ? 'Resubmit to L&D Unit' : 'Submit for review'}
            </button>
          </div>
        </div>

        {/* Live plan summary (FR-009) */}
        <aside className="card plan-summary">
          <div className="card-title"><h2><Icon name="plan" size={17} /> Plan summary</h2></div>
          <div className="row spread">
            <span className="small muted">Planned hours</span>
            <b style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: total > ANNUAL_HOUR_TARGET ? 'var(--danger)' : 'var(--navy)' }}>{total}<small className="muted" style={{ fontSize: 13 }}> / {ANNUAL_HOUR_TARGET} h</small></b>
          </div>
          <div className={`hours-meter ${total > ANNUAL_HOUR_TARGET ? 'over' : ''}`}><i style={{ width: `${Math.min(100, (total / ANNUAL_HOUR_TARGET) * 100)}%` }} /></div>
          {total > ANNUAL_HOUR_TARGET && <p className="field-msg">Over the annual target — submission is blocked.</p>}
          <p className="small muted">{rows.length} of {MAX_COMPETENCIES} competency slots used · {ANNUAL_HOUR_TARGET - total} h unallocated</p>
          <div className="form-section">
            <p className="field-label mb" style={{ marginBottom: 9 }}>Submission checklist</p>
            <ul className="checklist">
              {checklist.map(([ok, label], i) => (
                <li key={i} className={ok ? 'ok' : ''}><Icon name={ok ? 'checkCircle' : 'clock'} size={16} /> {label}</li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      <ConfirmModal open={confirmSubmit} onClose={() => setConfirmSubmit(false)} onConfirm={doSubmit}
        title={isResubmit ? 'Resubmit this IDP?' : 'Submit this IDP for review?'}
        body={`Your ${year} plan (${rows.length} competencies, ${total} h) will be routed to the OHRM L&D Unit. ${isResubmit ? 'The revision is recorded in the plan history.' : 'You cannot edit it while it is under review.'}`}
        confirmLabel={isResubmit ? 'Resubmit IDP' : 'Submit IDP'} />
    </div>
  )
}

// ── IDP detail (FR-012) ───────────────────────────────────────────────────────
export function IdpDetail() {
  const { id } = useParams()
  const { my, data } = useApp()
  const [tab, setTab] = useState('Overview')
  const plan = my.idps.find((p) => p.id === id)
  if (!plan) return <EmptyState icon="lock" title="IDP not found" body="This plan does not exist or belongs to another employee." action={<Link className="btn btn-primary" to="/idp">Back to My IDP</Link>} />

  const total = idpTotalHours(plan.competencies)
  const linkedApps = my.apps.filter((a) => a.idpId === plan.id)
  const reviewEvents = plan.trail.filter((t) => ['Approved', 'Returned', 'Submitted for review', 'Revised and resubmitted'].includes(t.action))

  return (
    <div>
      <PageHead crumbs={[{ label: 'My IDP', to: '/idp' }, { label: `CY ${plan.year}` }]}
        title={`CY ${plan.year} Individual Development Plan`}
        sub={`${plan.competencies.length} priority competencies · ${total} planned hours of the ${ANNUAL_HOUR_TARGET}-hour annual target`}
        actions={<>
          {['Draft', 'Returned'].includes(plan.state) && (
            <Link className="btn btn-primary" to={`/idp/${plan.id}/edit`}>
              <Icon name="edit" size={16} /> {plan.state === 'Returned' ? 'Revise & resubmit' : 'Continue draft'}
            </Link>
          )}
          <Link className="btn btn-ghost" to={`/print/idp/${plan.id}`}><Icon name="download" size={16} /> Download PDF</Link>
        </>} />

      <div className="row mb">
        <Chip status={plan.state} />
        {plan.submittedAt && <span className="small muted">Submitted {fmtDateTime(plan.submittedAt)}</span>}
        {plan.state === 'Approved' && <span className="small" style={{ color: 'var(--success)', fontWeight: 700 }}><Icon name="checkCircle" size={15} /> L&D applications unlocked for {plan.year}</span>}
      </div>

      {plan.state === 'Returned' && plan.remarks && (
        <Banner tone="danger" icon="undo" title="Returned by the OHRM L&D Unit"
          action={<Link className="btn btn-danger btn-sm" to={`/idp/${plan.id}/edit`}>Revise now</Link>}>{plan.remarks}</Banner>
      )}

      <div className="tabs" role="tablist">
        {['Overview', 'Competency Gaps', 'Activities', 'Approvals', 'History'].map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {tab === 'Overview' && (
        <div className="grid grid-2 enter">
          <section className="card">
            <div className="card-title"><h2><Icon name="plan" size={17} /> Plan overview</h2></div>
            <dl className="kv">
              <dt>Target year</dt><dd>{plan.year}</dd>
              <dt>State</dt><dd><Chip status={plan.state} /></dd>
              <dt>Competencies</dt><dd>{plan.competencies.length} of {MAX_COMPETENCIES}</dd>
              <dt>Planned hours</dt><dd>{total} / {ANNUAL_HOUR_TARGET} h</dd>
              <dt>Hours in applications</dt><dd>{linkedApps.filter((a) => ['InReview', 'Approved', 'Returned'].includes(a.state)).reduce((s, a) => s + Number(a.hours), 0)} h reserved</dd>
            </dl>
            <div className="hours-meter"><i style={{ width: `${Math.min(100, (total / ANNUAL_HOUR_TARGET) * 100)}%` }} /></div>
          </section>
          <section className="card">
            <div className="card-title"><h2><Icon name="file" size={17} /> Development justification</h2></div>
            <p style={{ fontSize: 14, lineHeight: 1.7 }}>{plan.justification || <span className="muted">No justification written yet.</span>}</p>
          </section>
        </div>
      )}

      {tab === 'Competency Gaps' && (
        <div className="table-wrap enter">
          <table className="tbl">
            <thead><tr><th>Competency</th><th>Category</th><th>Current → Target</th><th>Planned intervention</th><th>Quarter</th><th>Hours</th></tr></thead>
            <tbody>
              {plan.competencies.map((c) => (
                <tr key={c.id}>
                  <td className="t-main">{c.name}</td>
                  <td><Chip status={c.category} dot={false} /></td>
                  <td><LevelBar current={c.current} target={c.target} /></td>
                  <td>{c.intervention}</td>
                  <td>{c.quarter} {plan.year}</td>
                  <td><b>{c.hours} h</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'Activities' && (
        <div className="stack enter">
          {linkedApps.length === 0 && <EmptyState icon="send" title="No L&D applications linked yet"
            body={plan.state === 'Approved' ? 'Apply for activities that address these competency gaps.' : 'Applications unlock once this plan is approved.'}
            action={plan.state === 'Approved' ? <Link className="btn btn-primary" to="/apply">Apply for L&D</Link> : null} />}
          {linkedApps.map((a) => (
            <Link to={`/applications/${a.id}`} key={a.id} className="card" style={{ color: 'inherit' }}>
              <div className="row spread">
                <div>
                  <b>{a.ref || 'Draft'} · {a.title}</b>
                  <p className="small muted">{fmtRange(a.start, a.end)} · {fmtHours(a.hours)} · {a.modality}</p>
                </div>
                <Chip status={a.state}>{a.state === 'InReview' ? `Stage ${a.stage} of 5` : a.state}</Chip>
              </div>
            </Link>
          ))}
        </div>
      )}

      {tab === 'Approvals' && (
        <section className="card enter">
          <div className="card-title"><h2><Icon name="shield" size={17} /> Approval trail</h2></div>
          <ul className="trail">
            {reviewEvents.map((t, i) => (
              <li key={i}>
                <b>{t.action}</b>
                <small>{t.actor} · {fmtDateTime(t.at)}</small>
                {t.remarks && <p className="trail-remarks">{t.remarks}</p>}
              </li>
            ))}
          </ul>
          {plan.state === 'Submitted' && <p className="small muted"><Icon name="clock" size={14} /> Awaiting the OHRM L&D Unit decision.</p>}
        </section>
      )}

      {tab === 'History' && (
        <section className="card enter">
          <div className="card-title"><h2><Icon name="clock" size={17} /> Plan history</h2></div>
          <ul className="trail">
            {[...plan.trail].reverse().map((t, i) => (
              <li key={i}>
                <b>{t.action}</b>
                <small>{t.actor} · {fmtDateTime(t.at)}</small>
                {t.remarks && <p className="trail-remarks">{t.remarks}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
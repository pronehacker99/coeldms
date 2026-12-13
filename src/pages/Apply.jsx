import React, { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useApp } from '../store/store.jsx'
import { Icon, Chip, Banner, EmptyState, Field, FileChip, PageHead, StageTracker, ConfirmModal } from '../components/ui.jsx'
import {
  ACTIVITY_TYPES, MODALITIES, FUNDING_SOURCES, ANNUAL_HOUR_TARGET, LEAD_WORKING_DAYS,
  applicationErrors, reservedHours, earliestStartDate, fmtDate, fmtRange, fmtHours, fmtPeso,
  fileIssue, today,
} from '../lib/rules.js'

const EMPTY = {
  idpId: '', competencyId: '', activityId: '', title: '', type: '', provider: '', modality: '',
  start: '', end: '', hours: '', funding: '', cost: '', outcomes: '', doc: null,
}

export default function Apply({ mode }) {
  const { appId } = useParams()
  const [params] = useSearchParams()
  const { my, data, employee, saveAppDraft, submitApplication, toast } = useApp()
  const navigate = useNavigate()
  const year = new Date().getFullYear()
  const idp = my.idps.find((p) => p.year === year && p.state === 'Approved')
  const draft = params.get('draft') ? my.apps.find((a) => a.id === params.get('draft') && a.state === 'Draft') : null
  const preset = params.get('activity') ? data.activities.find((a) => a.id === params.get('activity') && a.status !== 'Cancelled') : null

  const [form, setForm] = useState(() => draft
    ? { ...EMPTY, ...draft }
    : {
        ...EMPTY, idpId: idp?.id || '',
        ...(preset ? { activityId: preset.id, title: preset.title, type: preset.type, provider: preset.provider, start: preset.start, end: preset.end, hours: preset.hours } : {}),
      })
  const [attempted, setAttempted] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  // ── Confirmation screen (FR-017, Figure 5.8) ──
  if (mode === 'confirmation') {
    const app = my.apps.find((a) => a.id === appId)
    if (!app) return <EmptyState icon="alert" title="Application not found" action={<Link className="btn btn-primary" to="/applications">My Applications</Link>} />
    const comp = my.idps.flatMap((p) => p.competencies).find((c) => c.id === app.competencyId)
    return (
      <div style={{ maxWidth: 720, margin: '0 auto' }}>
        <div className="card enter" style={{ textAlign: 'center', padding: '38px 30px' }}>
          <span className="empty-icon" style={{ margin: '0 auto 14px', background: 'var(--success-bg)', color: 'var(--success)', borderColor: '#bcd9c5', width: 72, height: 72 }}>
            <Icon name="checkCircle" size={36} />
          </span>
          <h1>Application submitted</h1>
          <p className="muted mt" style={{ maxWidth: 480, margin: '10px auto 0' }}>
            Your request entered the five-stage approval route. Track its progress in My Applications —
            you will be notified at every endorsement.
          </p>
          <div className="doc-code" style={{ display: 'inline-block', fontSize: 19, margin: '18px 0 6px', padding: '8px 20px' }}>{app.ref}</div>
          <p className="small muted">Keep this reference number for follow-ups with OHRM.</p>

          <dl className="kv" style={{ textAlign: 'left', maxWidth: 460, margin: '22px auto' }}>
            <dt>Activity</dt><dd>{app.title}</dd>
            <dt>Competency gap</dt><dd>{comp?.name || '—'}</dd>
            <dt>Schedule</dt><dd>{fmtRange(app.start, app.end)}</dd>
            <dt>Hours</dt><dd>{fmtHours(app.hours)}</dd>
            <dt>Estimated cost</dt><dd>{fmtPeso(app.cost)} · {app.funding}</dd>
            <dt>Current stage</dt><dd><Chip status="InReview">Stage {app.stage} of 5 · Office Head</Chip></dd>
          </dl>

          <StageTracker app={app} />

          <div className="row mt" style={{ justifyContent: 'center' }}>
            <Link className="btn btn-primary" to={`/applications/${app.id}`}><Icon name="apps" size={16} /> Track this application</Link>
            <Link className="btn btn-ghost" to="/">Back to dashboard</Link>
          </div>
        </div>
      </div>
    )
  }

  // ── Locked without an approved IDP (FR-015) ──
  if (!idp) {
    const pending = my.idps.find((p) => p.year === year)
    return (
      <div>
        <PageHead crumbs={[{ label: 'Apply for L&D' }]} title="Apply for Learning & Development" />
        <div className="card lock-panel enter">
          <span className="empty-icon"><Icon name="lock" size={30} /></span>
          <h2>L&D applications are locked</h2>
          <p className="muted" style={{ maxWidth: 480, margin: '8px auto 18px' }}>
            {!pending && `You need an approved ${year} Individual Development Plan before applying. Create your IDP from your IPCR competency gaps and submit it to the OHRM L&D Unit.`}
            {pending?.state === 'Draft' && 'Your IDP is still a draft. Finish and submit it — applications unlock after the OHRM L&D Unit approves your plan.'}
            {pending?.state === 'Submitted' && 'Your IDP is under review by the OHRM L&D Unit. Applications unlock as soon as it is approved.'}
            {pending?.state === 'Returned' && 'Your IDP was returned with remarks. Revise and resubmit it — applications stay locked until the plan is approved.'}
          </p>
          <Link className="btn btn-primary" to={pending ? `/idp/${pending.id}` : '/idp/new'}>
            <Icon name="plan" size={16} /> {!pending ? 'Create my IDP' : pending.state === 'Draft' ? 'Continue my draft' : 'Open my IDP'}
          </Link>
        </div>
      </div>
    )
  }

  const remaining = ANNUAL_HOUR_TARGET - reservedHours(my.apps, idp.id, draft?.id)
  const earliest = earliestStartDate()
  const errs = applicationErrors(form, { idp, applications: my.apps })
  const err = (k) => (attempted ? errs[k] : undefined)

  const pickActivity = (e) => {
    const actId = e.target.value
    if (!actId) { setForm({ ...form, activityId: '' }); return }
    const a = data.activities.find((x) => x.id === actId)
    setForm({ ...form, activityId: actId, title: a.title, type: a.type, provider: a.provider, start: a.start, end: a.end, hours: a.hours })
  }

  const onFile = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const issue = fileIssue(f)
    if (issue) { toast('error', issue); return }
    setForm({ ...form, doc: { name: f.name, size: f.size, type: f.type } })
    toast('success', 'Supporting document attached.')
  }

  const fields = () => ({
    idpId: idp.id, competencyId: form.competencyId, activityId: form.activityId || null,
    title: form.title.trim(), type: form.type, provider: form.provider.trim(), modality: form.modality,
    start: form.start, end: form.end, hours: Number(form.hours) || '', funding: form.funding,
    cost: form.cost === '' ? '' : Number(form.cost), outcomes: form.outcomes.trim(), doc: form.doc,
  })

  const saveDraft = () => {
    const id = saveAppDraft(fields(), draft?.id)
    toast('success', 'Application draft saved with its attachment.')
    navigate('/applications')
  }

  const doSubmit = () => {
    const res = submitApplication(fields(), draft?.id)
    if (res.errors) { setAttempted(true); toast('error', 'Submission blocked — correct the highlighted items.'); return }
    toast('success', `Application ${res.ref} submitted to the approval route.`)
    navigate(`/apply/confirmation/${res.id}`)
  }

  const checklist = [
    [!!form.competencyId, 'Linked to an approved IDP competency gap'],
    [!!form.title && !!form.type && !!form.provider && !!form.modality, 'Activity details complete'],
    [!!form.start && !!form.end && !errs.start && !errs.end, `Schedule ≥ ${LEAD_WORKING_DAYS} working days away`],
    [Number(form.hours) > 0 && !errs.hours, `Hours within remaining allocation (${remaining} h)`],
    [!!form.funding && form.cost !== '' && !!form.outcomes.trim(), 'Funding, cost, and expected outcomes'],
    [!!form.doc, 'Supporting document attached'],
  ]

  return (
    <div>
      <PageHead crumbs={[{ label: 'Apply for L&D' }]} title={draft ? 'Resume application draft' : 'Apply for Learning & Development'}
        sub={`Every application must address a competency gap in your approved ${year} IDP and enter the five-stage approval route.`} />

      <div className="grid" style={{ gridTemplateColumns: '1fr 300px', alignItems: 'start' }}>
        <div className="card">
          <fieldset className="form-section">
            <legend>1 · Competency link</legend>
            <div className="form-grid">
              <Field label="IDP competency gap" required error={err('competencyId')} className="span-2"
                hint={`From your approved CY ${year} IDP · ${remaining} h remaining of ${ANNUAL_HOUR_TARGET} h`}>
                <select value={form.competencyId} onChange={set('competencyId')}>
                  <option value="">Select a competency gap…</option>
                  {idp.competencies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} — {c.category}, level {c.current} → {c.target} ({c.quarter})</option>
                  ))}
                </select>
              </Field>
            </div>
          </fieldset>

          <fieldset className="form-section">
            <legend>2 · Activity details</legend>
            <div className="form-grid">
              <Field label="Pick from the training calendar" className="span-2" hint="Optional — choosing a session auto-fills the details below. Unlisted activities can be entered manually.">
                <select value={form.activityId} onChange={pickActivity}>
                  <option value="">Not in the calendar / enter manually…</option>
                  {data.activities.filter((a) => a.status !== 'Cancelled' && a.start >= today()).map((a) => (
                    <option key={a.id} value={a.id}>{a.title} · {fmtDate(a.start)} · {a.hours} h</option>
                  ))}
                </select>
              </Field>
              <Field label="Activity title" required error={err('title')} className="span-2">
                <input value={form.title} onChange={set('title')} placeholder="e.g., Advanced Spreadsheet Training" />
              </Field>
              <Field label="Activity type" required error={err('type')}>
                <select value={form.type} onChange={set('type')}>
                  <option value="">Select…</option>
                  {ACTIVITY_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Provider / organizer" required error={err('provider')}>
                <input value={form.provider} onChange={set('provider')} placeholder="e.g., Civil Service Commission – Region X" />
              </Field>
              <Field label="Modality" required error={err('modality')}>
                <select value={form.modality} onChange={set('modality')}>
                  <option value="">Select…</option>
                  {MODALITIES.map((m) => <option key={m}>{m}</option>)}
                </select>
              </Field>
              <Field label="Hours" required error={err('hours')} hint={`${remaining} h remaining in your IDP`}>
                <input type="number" min="1" step="0.5" value={form.hours} onChange={set('hours')} />
              </Field>
              <Field label="Start date" required error={err('start')} hint={`Earliest allowed: ${fmtDate(earliest)}`}>
                <input type="date" value={form.start} min={earliest} onChange={set('start')} />
              </Field>
              <Field label="End date" required error={err('end')}>
                <input type="date" value={form.end} min={form.start || earliest} onChange={set('end')} />
              </Field>
            </div>
          </fieldset>

          <fieldset className="form-section">
            <legend>3 · Funding & expected outcomes</legend>
            <div className="form-grid">
              <Field label="Funding source" required error={err('funding')}>
                <select value={form.funding} onChange={set('funding')}>
                  <option value="">Select…</option>
                  {FUNDING_SOURCES.map((f) => <option key={f}>{f}</option>)}
                </select>
              </Field>
              <Field label="Estimated cost (PHP)" required error={err('cost')} hint="Enter 0 if there is no cost to government">
                <input type="number" min="0" step="0.01" value={form.cost} onChange={set('cost')} />
              </Field>
              <Field label="Expected outcomes" required error={err('outcomes')} className="span-2"
                hint="How will you apply this learning to your duties and the linked competency gap?">
                <textarea rows={3} value={form.outcomes} onChange={set('outcomes')} placeholder="After this activity I will be able to…" />
              </Field>
            </div>
          </fieldset>

          <fieldset className="form-section">
            <legend>4 · Supporting document</legend>
            <Field label="Official invitation / program brochure" required error={err('doc')} hint="PDF, JPG, or PNG · max 5 MB">
              {form.doc ? (
                <FileChip doc={form.doc} onRemove={() => setForm({ ...form, doc: null })} />
              ) : (
                <label className="upload-zone">
                  <Icon name="upload" size={22} />
                  <span><b>Click to attach</b> the official invitation or program brochure</span>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" hidden onChange={onFile} />
                </label>
              )}
            </Field>
          </fieldset>

          <div className="row mt" style={{ justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost" onClick={saveDraft}><Icon name="file" size={16} /> Save as draft</button>
            <button className="btn btn-primary" onClick={() => { setAttempted(true); if (Object.keys(errs).length) { toast('error', 'Submission blocked — correct the highlighted items.'); return } setConfirm(true) }}>
              <Icon name="send" size={16} /> Submit application
            </button>
          </div>
        </div>

        <aside className="stack plan-summary">
          <div className="card">
            <div className="card-title"><h2><Icon name="shield" size={17} /> Eligibility</h2></div>
            <ul className="checklist">
              <li className="ok"><Icon name="checkCircle" size={16} /> Approved {year} IDP on file</li>
              <li className="ok"><Icon name="checkCircle" size={16} /> {remaining} h remaining allocation</li>
              <li className="ok"><Icon name="checkCircle" size={16} /> Earliest start: {fmtDate(earliest)}</li>
            </ul>
            <p className="small muted mt">Route: Applicant → Office Head → OHRM L&D Unit → OVCAA/OVCFA → Chancellor.</p>
          </div>
          <div className="card">
            <div className="card-title"><h2><Icon name="check" size={17} /> Submission checklist</h2></div>
            <ul className="checklist">
              {checklist.map(([ok, label], i) => (
                <li key={i} className={ok ? 'ok' : ''}><Icon name={ok ? 'checkCircle' : 'clock'} size={16} /> {label}</li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      <ConfirmModal open={confirm} onClose={() => setConfirm(false)} onConfirm={doSubmit}
        title="Submit this application?"
        body={`“${form.title}” (${form.hours} h, ${fmtRange(form.start, form.end)}) will be routed to your Office Head for Stage 2 endorsement. ${form.hours} h will be reserved from your IDP allocation.`}
        confirmLabel="Submit to approval route" />
    </div>
  )
}
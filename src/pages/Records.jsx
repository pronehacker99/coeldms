import React, { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../store/store.jsx'
import { Icon, Chip, Banner, Modal, Field, FileChip, EmptyState, PageHead } from '../components/ui.jsx'
import { ANNUAL_HOUR_TARGET, LAP_DAYS, lapDueDate, fmtDate, fmtDateTime, fmtHours, today } from '../lib/rules.js'

const recordStatus = (r) => {
  if (!r.lap && today() > lapDueDate(r.completionDate)) return 'Overdue'
  if (r.certificate?.state === 'Verified' && r.lap) return 'Complete'
  if (!r.certificate) return 'AwaitingCert'
  if (!r.lap) return 'AwaitingLAP'
  return 'PendingVerify'
}
const STATUS_META = {
  Complete: { label: 'Complete', chip: 'Approved' },
  Overdue: { label: 'LAP overdue', chip: 'Overdue' },
  AwaitingCert: { label: 'Certificate needed', chip: 'Missing' },
  AwaitingLAP: { label: 'LAP needed', chip: 'Pending' },
  PendingVerify: { label: 'Verification pending', chip: 'Pending' },
}

// ── Training records, certificates, LAP (FR-026 … FR-030 · Figures 5.12–5.13) ─
export default function Records() {
  const { my, uploadCertificate, submitLAP, toast } = useApp()
  const [year, setYear] = useState('All')
  const [status, setStatus] = useState('All')
  const [lapFor, setLapFor] = useState(null)
  const [lapText, setLapText] = useState('')
  const fileRefs = useRef({})

  const years = [...new Set(my.records.map((r) => r.completionDate.slice(0, 4)))].sort((a, b) => b - a)
  const rows = my.records
    .filter((r) => year === 'All' || r.completionDate.startsWith(year))
    .filter((r) => status === 'All' || recordStatus(r) === status)
    .sort((a, b) => b.completionDate.localeCompare(a.completionDate))

  const verifiedHours = my.records.filter((r) => r.certificate?.state === 'Verified').reduce((s, r) => s + Number(r.hours || 0), 0)
  const pendingCerts = my.records.filter((r) => r.certificate && r.certificate.state !== 'Verified').length
  const missingCerts = my.records.filter((r) => !r.certificate).length
  const overdueLaps = my.records.filter((r) => !r.lap && today() > lapDueDate(r.completionDate)).length

  const onCert = (recordId) => (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const res = uploadCertificate(recordId, { name: f.name, size: f.size, type: f.type })
    if (res.error) { toast('error', res.error); return }
    toast('success', 'Certificate uploaded. The OHRM L&D Unit was notified for verification.')
  }

  const lapRec = lapFor ? my.records.find((r) => r.id === lapFor) : null
  const doLap = () => {
    const res = submitLAP(lapFor, lapText)
    if (res.error) { toast('error', res.error); return }
    const late = today() > lapDueDate(lapRec.completionDate)
    toast('success', late ? 'LAP recorded — flagged Overdue (late submission).' : 'LAP submitted on time. Nice work!')
    setLapFor(null); setLapText('')
  }

  return (
    <div>
      <PageHead crumbs={[{ label: 'Training Records' }]} title="My Training Records"
        sub="Completed activities become training records. Upload the certificate for OHRM verification and submit your Learning Action Plan within 5 days of completion."
        actions={<Link className="btn btn-primary" to="/print/transcript"><Icon name="download" size={16} /> Transcript PDF</Link>} />

      <div className="grid grid-4 mb">
        <div className="stat" style={{ '--stat-accent': 'var(--success)' }}>
          <span className="stat-label"><Icon name="checkCircle" size={15} /> Verified hours</span>
          <div className="stat-value">{verifiedHours}<small> / {ANNUAL_HOUR_TARGET} h</small></div>
          <div className="stat-foot">Credited after certificate verification</div>
        </div>
        <div className="stat" style={{ '--stat-accent': 'var(--info)' }}>
          <span className="stat-label"><Icon name="records" size={15} /> Records</span>
          <div className="stat-value">{my.records.length}</div>
          <div className="stat-foot">Completed L&D activities on file</div>
        </div>
        <div className="stat" style={{ '--stat-accent': 'var(--warn)' }}>
          <span className="stat-label"><Icon name="upload" size={15} /> Certificates</span>
          <div className="stat-value">{missingCerts + pendingCerts}</div>
          <div className="stat-foot">{missingCerts} to upload · {pendingCerts} awaiting verification</div>
        </div>
        <button className="stat" style={{ '--stat-accent': 'var(--danger)', cursor: 'pointer', textAlign: 'left', border: status === 'Overdue' ? '1.5px solid var(--navy)' : undefined }}
          onClick={() => setStatus(status === 'Overdue' ? 'All' : 'Overdue')}>
          <span className="stat-label"><Icon name="clock" size={15} /> Overdue LAPs</span>
          <div className="stat-value">{overdueLaps}</div>
          <div className="stat-foot">Due completion + {LAP_DAYS} days · click to filter</div>
        </button>
      </div>

      {overdueLaps > 0 && status !== 'Overdue' && (
        <Banner tone="danger" icon="clock" title={`${overdueLaps} Learning Action Plan${overdueLaps > 1 ? 's are' : ' is'} overdue.`}
          action={<button className="btn btn-danger btn-sm" onClick={() => setStatus('Overdue')}>Review now</button>}>
          Late submissions are permanently flagged Overdue in your transcript.
        </Banner>
      )}

      <div className="row mb">
        <div className="seg" role="group" aria-label="Filter by year">
          {['All', ...years].map((y) => <button key={y} className={year === y ? 'on' : ''} onClick={() => setYear(y)}>{y}</button>)}
        </div>
        <div className="seg" role="group" aria-label="Filter by status">
          {[['All', 'All'], ['Complete', 'Complete'], ['AwaitingCert', 'Certificate needed'], ['PendingVerify', 'Verifying'], ['AwaitingLAP', 'LAP needed'], ['Overdue', 'Overdue']].map(([k, label]) => (
            <button key={k} className={status === k ? 'on' : ''} onClick={() => setStatus(k)}>{label}</button>
          ))}
        </div>
      </div>

      {rows.length === 0 && (
        <EmptyState icon="records" title={my.records.length === 0 ? 'No training records yet' : 'No records match these filters'}
          body={my.records.length === 0
            ? 'A record is created automatically when an approved L&D activity is completed. Apply for a session from the training calendar to get started.'
            : 'Try a different year or status filter.'}
          action={my.records.length === 0 ? <Link className="btn btn-primary" to="/calendar">Browse the calendar</Link> : null} />
      )}

      <div className="stack">
        {rows.map((r) => {
          const st = recordStatus(r)
          const due = lapDueDate(r.completionDate)
          const late = !r.lap && today() > due
          return (
            <section key={r.id} className="card enter">
              <div className="row spread" style={{ alignItems: 'flex-start' }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div className="row">
                    <h2>{r.title}</h2>
                    <Chip status={STATUS_META[st].chip}>{STATUS_META[st].label}</Chip>
                  </div>
                  <p className="small muted">{r.type} · {r.provider} · completed {fmtDate(r.completionDate)} · {fmtHours(r.hours)}</p>
                </div>
                <Link className="btn btn-ghost btn-sm" to={`/applications/${r.applicationId}`}>Application <Icon name="chevR" size={14} /></Link>
              </div>

              <div className="grid grid-2 mt">
                {/* Certificate (FR-027, FR-028) */}
                <div className="form-section" style={{ marginTop: 0 }}>
                  <p className="field-label"><Icon name="award" size={14} /> Certificate of participation</p>
                  {!r.certificate && (
                    <>
                      <label className="upload-zone mt" style={{ marginTop: 10 }}>
                        <Icon name="upload" size={22} />
                        <span><b>Upload certificate</b> — PDF, JPG, or PNG · max 5 MB</span>
                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" hidden ref={(el) => (fileRefs.current[r.id] = el)} onChange={onCert(r.id)} />
                      </label>
                      <p className="small muted" style={{ marginTop: 8 }}>Hours count toward your {ANNUAL_HOUR_TARGET}-hour target only after OHRM verification.</p>
                    </>
                  )}
                  {r.certificate && (
                    <div className="mt" style={{ marginTop: 10 }}>
                      <div className="row">
                        <FileChip doc={r.certificate} />
                        <Chip status={r.certificate.state}>{r.certificate.state === 'Verified' ? 'Verified' : 'Pending verification'}</Chip>
                      </div>
                      <p className="small muted" style={{ marginTop: 8 }}>
                        {r.certificate.state === 'Verified'
                          ? <>Verified by {r.certificate.verifiedBy} on {fmtDate(r.certificate.verifiedAt.slice(0, 10))} — <b style={{ color: 'var(--success)' }}>{fmtHours(r.hours)} credited</b>.</>
                          : <>Uploaded {fmtDateTime(r.certificate.uploadedAt)} · the OHRM L&D Unit has been notified.</>}
                      </p>
                      {r.certificate.state !== 'Verified' && (
                        <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={() => fileRefs.current[r.id]?.click()}>
                          <Icon name="refresh" size={14} /> Replace file
                        </button>
                      )}
                      <input type="file" accept=".pdf,.jpg,.jpeg,.png" hidden ref={(el) => (fileRefs.current[r.id] = el)} onChange={onCert(r.id)} />
                    </div>
                  )}
                </div>

                {/* LAP (FR-029) */}
                <div className="form-section" style={{ marginTop: 0 }}>
                  <p className="field-label"><Icon name="edit" size={14} /> Learning Action Plan</p>
                  {!r.lap && (
                    <div className="mt" style={{ marginTop: 10 }}>
                      <p className="small" style={{ color: late ? 'var(--danger)' : 'var(--warn)', fontWeight: 600 }}>
                        <Icon name="clock" size={13} /> Due {fmtDate(due)} ({LAP_DAYS} days after completion){late ? ' — OVERDUE' : ''}
                      </p>
                      <p className="small muted" style={{ marginTop: 6 }}>Describe how you will apply what you learned to your work.</p>
                      <button className={`btn ${late ? 'btn-danger' : 'btn-primary'} btn-sm`} style={{ marginTop: 10 }} onClick={() => { setLapFor(r.id); setLapText('') }}>
                        <Icon name="send" size={14} /> Submit LAP
                      </button>
                    </div>
                  )}
                  {r.lap && (
                    <div className="mt" style={{ marginTop: 10 }}>
                      <div className="row">
                        <Chip status={r.lap.state}>{r.lap.state === 'OnTime' ? 'On time' : 'Overdue (late)'}</Chip>
                        <span className="small muted">Submitted {fmtDateTime(r.lap.submittedAt)}</span>
                      </div>
                      <p className="small" style={{ marginTop: 8, background: 'var(--overlay)', borderLeft: '3px solid var(--gold)', padding: '8px 12px', borderRadius: '0 8px 8px 0' }}>{r.lap.text}</p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )
        })}
      </div>

      <Modal open={!!lapRec} onClose={() => setLapFor(null)} title={`Learning Action Plan — ${lapRec?.title || ''}`}
        footer={<>
          <button className="btn btn-ghost" onClick={() => setLapFor(null)}>Cancel</button>
          <button className="btn btn-primary" onClick={doLap} disabled={!lapText.trim()}><Icon name="send" size={15} /> Submit LAP</button>
        </>}>
        {lapRec && (
          <>
            {today() > lapDueDate(lapRec.completionDate)
              ? <Banner tone="danger" icon="clock" title={`This LAP was due ${fmtDate(lapDueDate(lapRec.completionDate))}.`}>Submitting now will record it as <b>Overdue</b>.</Banner>
              : <Banner tone="info" icon="clock" title={`Due ${fmtDate(lapDueDate(lapRec.completionDate))} — you are within the 5-day window.`} />}
            <Field label="How will you apply this learning to your work?" required
              hint="One LAP per training record. It becomes part of your permanent L&D transcript.">
              <textarea rows={5} value={lapText} onChange={(e) => setLapText(e.target.value)}
                placeholder="e.g., I will apply the records classification scheme to our office files within the next month and share the workflow with my unit…" />
            </Field>
          </>
        )}
      </Modal>
    </div>
  )
}
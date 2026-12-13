import React from 'react'
import { Link, useParams } from 'react-router-dom'
import { useApp } from '../store/store.jsx'
import { Icon, EmptyState } from '../components/ui.jsx'
import { Seal } from '../components/Shell.jsx'
import { fmtDate, fmtDateTime, fmtRange, fmtHours, fmtPeso, idpTotalHours, LEVEL_LABELS } from '../lib/rules.js'

// ── Shared formal-document chrome (FR-012, FR-023, FR-030 “PDF download”) ─────
function DocHead() {
  return (
    <header className="doc-head">
      <Seal size={62} />
      <h2>Mindanao State University – Naawan</h2>
      <p>Office of Human Resource Management · Learning &amp; Development Section</p>
      <p>Naawan, Misamis Oriental · ohrm@msunaawan.edu.ph</p>
    </header>
  )
}

function PrintBar({ backTo, backLabel, docLabel }) {
  return (
    <div className="print-bar">
      <Link className="btn btn-ghost btn-sm" to={backTo}><Icon name="chevL" size={15} /> {backLabel}</Link>
      <div className="row">
        <span className="small muted">{docLabel} · print or save as PDF</span>
        <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
          <Icon name="printer" size={15} /> Download PDF
        </button>
      </div>
    </div>
  )
}

// ── Official L&D Authority to Attend (FR-022, FR-023 · Figure 5.10) ──────────
export function PermitDocument({ app, permit }) {
  const { data } = useApp()
  const owner = data.employees.find((e) => e.id === app.employeeId)
  const unit = data.units.find((u) => u.id === owner?.unitId)
  const idp = data.idps.find((p) => p.id === app.idpId)
  const comp = idp?.competencies.find((c) => c.id === app.competencyId)
  const sig = (seq) => app.stages.find((s) => s.seq === seq)
  return (
    <article className="doc">
      <span className="doc-watermark">MSU NAAWAN</span>
      <DocHead />
      <div className="doc-title">
        <p>Official L&amp;D Authority to Attend</p>
        <h1>Authority to Attend</h1>
      </div>
      <div className="doc-meta">
        <span>Permit No. <b className="doc-code">{permit.no}</b></span>
        <span>Authenticity Code <b className="doc-code">{permit.code}</b></span>
        <span>Issued <b>{fmtDate(permit.issuedAt.slice(0, 10))}</b></span>
      </div>
      <div className="doc-body">
        <p>
          Authority is hereby granted to <b>{owner?.name}</b>, {owner?.position} of the{' '}
          <b>{unit?.name}</b> (Employee ID {owner?.code}), to attend the learning and development
          activity described below on official time, pursuant to the approved CY {idp?.year} Individual
          Development Plan and the five-stage L&amp;D approval route of MSU Naawan.
        </p>
        <table className="doc-table">
          <tbody>
            <tr><th>Activity</th><td colSpan={3}><b>{app.title}</b></td></tr>
            <tr><th>Type / Modality</th><td>{app.type} · {app.modality}</td><th>Provider</th><td>{app.provider}</td></tr>
            <tr><th>Schedule</th><td>{fmtRange(app.start, app.end)}</td><th>Learning hours</th><td>{fmtHours(app.hours)}</td></tr>
            <tr><th>IDP competency</th><td>{comp ? `${comp.name} (${comp.category}, level ${comp.current} → ${comp.target})` : '—'}</td><th>Application ref.</th><td>{app.ref}</td></tr>
            <tr><th>Funding source</th><td>{app.funding}</td><th>Estimated cost</th><td>{fmtPeso(app.cost)}</td></tr>
          </tbody>
        </table>
        <p><b>Conditions of this authority:</b></p>
        <p>
          1. The grantee shall submit a <b>Learning Action Plan (LAP)</b> and the <b>certificate of
          participation/completion</b> to the OHRM L&amp;D Unit within five (5) days after the activity —
          on or before <b>{fmtDate(permit.dueDate)}</b>. Learning hours are credited to the annual
          40-hour L&amp;D target only after the certificate is verified by the OHRM L&amp;D Unit.
        </p>
        <p>
          2. Any cancellation or change of schedule must be reported to the OHRM L&amp;D Unit before the
          activity date. This permit is non-transferable and covers only the activity stated above.
        </p>
        <p>
          3. This document may be verified through COELDMS using the permit number and authenticity
          code shown above.
        </p>
      </div>
      <div className="doc-signs">
        {[
          [2, 'Endorsed by', 'Office Head'],
          [3, 'Verified by', 'OHRM L&D Unit'],
          [4, 'Reviewed by', 'OVCAA / OVCFA'],
          [5, 'Approved by', 'Chancellor'],
        ].map(([seq, verb, role]) => {
          const s = sig(seq)
          return (
            <div className="doc-sign" key={seq}>
              <div className="sig-line">{s?.by || '—'}</div>
              {verb} · {role}
              <small>{s?.at ? fmtDateTime(s.at) : ''}</small>
            </div>
          )
        })}
      </div>
      <div className="doc-note">
        <b>Post-training compliance:</b> LAP and certificate due {fmtDate(permit.dueDate)}.
        Late LAP submissions are automatically flagged <b>Overdue</b> in the employee’s training record.
      </div>
    </article>
  )
}

// ── Printable IDP (FR-012 · Figure 5.5) ───────────────────────────────────────
export function IdpDocument({ idp }) {
  const { data } = useApp()
  const owner = data.employees.find((e) => e.id === idp.employeeId)
  const unit = data.units.find((u) => u.id === owner?.unitId)
  const reviewer = data.accounts.find((a) => a.id === idp.reviewedBy)
  const reviewerEmp = reviewer ? data.employees.find((e) => e.id === reviewer.employeeId) : null
  const total = idpTotalHours(idp.competencies)
  return (
    <article className="doc">
      <span className="doc-watermark">IDP</span>
      <DocHead />
      <div className="doc-title">
        <p>Competency-Based Employee Learning &amp; Development</p>
        <h1>Individual Development Plan · CY {idp.year}</h1>
      </div>
      <div className="doc-meta">
        <span>Employee <b>{owner?.name}</b></span>
        <span>Position <b>{owner?.position}</b></span>
        <span>Office <b>{unit?.short}</b></span>
        <span>Status <b>{idp.state}</b></span>
      </div>
      <div className="doc-body">
        <p><b>Development justification.</b> {idp.justification}</p>
        <table className="doc-table">
          <thead>
            <tr><th>#</th><th>Priority competency</th><th>Category</th><th>Level</th><th>Planned L&amp;D intervention</th><th>Quarter</th><th>Hours</th></tr>
          </thead>
          <tbody>
            {idp.competencies.map((c, i) => (
              <tr key={c.id}>
                <td>{i + 1}</td>
                <td><b>{c.name}</b></td>
                <td>{c.category}</td>
                <td>{c.current} ({LEVEL_LABELS[c.current]}) → {c.target} ({LEVEL_LABELS[c.target]})</td>
                <td>{c.intervention}</td>
                <td>{c.quarter}</td>
                <td>{fmtHours(c.hours)}</td>
              </tr>
            ))}
            <tr><th colSpan={6}>Total planned hours vs 40-hour annual target</th><td><b>{fmtHours(total)} / 40 h</b></td></tr>
          </tbody>
        </table>
        {idp.state === 'Approved' && (
          <p>
            This plan was approved by the OHRM L&amp;D Unit
            {idp.trail.filter((t) => t.action === 'Approved').slice(-1)[0] ? ` on ${fmtDate(idp.trail.filter((t) => t.action === 'Approved').slice(-1)[0].at.slice(0, 10))}` : ''}.
            L&amp;D applications for CY {idp.year} must address the competency gaps listed above.
          </p>
        )}
        {idp.state !== 'Approved' && <p><i>This copy reflects a {idp.state.toLowerCase()} plan and is not yet an approved development authority.</i></p>}
      </div>
      <div className="doc-signs">
        <div className="doc-sign">
          <div className="sig-line">{owner?.name}</div>
          Employee · Prepared by
          <small>{idp.submittedAt ? fmtDateTime(idp.submittedAt) : 'Not yet submitted'}</small>
        </div>
        <div className="doc-sign">
          <div className="sig-line">{reviewerEmp?.name || 'OHRM L&D Unit'}</div>
          OHRM L&amp;D Unit · {idp.state === 'Approved' ? 'Approved by' : 'Reviewed by'}
          <small>{idp.state === 'Approved' && idp.trail.filter((t) => t.action === 'Approved').slice(-1)[0] ? fmtDateTime(idp.trail.filter((t) => t.action === 'Approved').slice(-1)[0].at) : ''}</small>
        </div>
      </div>
    </article>
  )
}

// ── Printable transcript of verified records (FR-030 · Figure 5.13) ──────────
export function TranscriptDocument() {
  const { employee, my, data } = useApp()
  const unit = data.units.find((u) => u.id === employee?.unitId)
  const ldAcc = data.accounts.find((a) => a.role === 'LDUnit')
  const ldOfficer = ldAcc ? data.employees.find((e) => e.id === ldAcc.employeeId) : null
  const verified = my.records
    .filter((r) => r.certificate?.state === 'Verified')
    .sort((a, b) => a.completionDate.localeCompare(b.completionDate))
  const total = verified.reduce((s, r) => s + Number(r.hours || 0), 0)
  return (
    <article className="doc">
      <span className="doc-watermark">TRANSCRIPT</span>
      <DocHead />
      <div className="doc-title">
        <p>Learning &amp; Development Transcript</p>
        <h1>Transcript of Verified L&amp;D Records</h1>
      </div>
      <div className="doc-meta">
        <span>Employee <b>{employee?.name}</b></span>
        <span>Employee ID <b>{employee?.code}</b></span>
        <span>Office <b>{unit?.name}</b></span>
        <span>Generated <b>{fmtDate(new Date().toISOString().slice(0, 10))}</b></span>
      </div>
      <div className="doc-body">
        <p>
          This transcript lists completed L&amp;D activities whose certificates of participation have
          been verified by the OHRM L&amp;D Unit. Only verified hours are credited against the 40-hour
          annual development target.
        </p>
        <table className="doc-table">
          <thead>
            <tr><th>Completion date</th><th>Activity</th><th>Provider</th><th>Type</th><th>Hours</th><th>LAP</th></tr>
          </thead>
          <tbody>
            {verified.map((r) => (
              <tr key={r.id}>
                <td>{fmtDate(r.completionDate)}</td>
                <td><b>{r.title}</b></td>
                <td>{r.provider}</td>
                <td>{r.type}</td>
                <td>{fmtHours(r.hours)}</td>
                <td>{r.lap ? (r.lap.state === 'OnTime' ? 'On time' : 'Overdue (late)') : 'Not yet submitted'}</td>
              </tr>
            ))}
            {verified.length === 0 && <tr><td colSpan={6}>No verified training records yet.</td></tr>}
            <tr><th colSpan={4}>Total verified learning hours</th><td colSpan={2}><b>{fmtHours(total)}</b></td></tr>
          </tbody>
        </table>
      </div>
      <div className="doc-signs">
        <div className="doc-sign">
          <div className="sig-line">{employee?.name}</div>
          Employee
        </div>
        <div className="doc-sign">
          <div className="sig-line">{ldOfficer?.name || 'OHRM L&D Unit'}</div>
          {ldOfficer?.position || 'L&D Officer'} · OHRM L&amp;D Unit
          <small>Certifying officer</small>
        </div>
      </div>
      <div className="doc-note">
        Records with pending certificates or unsubmitted Learning Action Plans are excluded from this
        transcript until verified by the OHRM L&amp;D Unit.
      </div>
    </article>
  )
}

// ── Print routes (no app shell; @media print hides the toolbar) ───────────────
export function PrintPermit() {
  const { appId } = useParams()
  const { data } = useApp()
  const app = data.applications.find((a) => a.id === appId)
  const permit = data.permits.find((p) => p.applicationId === appId)
  if (!app || !permit) {
    return <div className="page"><EmptyState icon="award" title="Permit not available"
      body="A permit is issued only after the Chancellor grants final approval."
      action={<Link className="btn btn-primary" to="/applications">My Applications</Link>} /></div>
  }
  return (
    <div className="page">
      <PrintBar backTo={`/permit/${app.id}`} backLabel="Back to permit" docLabel={permit.no} />
      <PermitDocument app={app} permit={permit} />
    </div>
  )
}

export function PrintIdp() {
  const { id } = useParams()
  const { data } = useApp()
  const idp = data.idps.find((p) => p.id === id)
  if (!idp) {
    return <div className="page"><EmptyState icon="plan" title="IDP not found" action={<Link className="btn btn-primary" to="/idp">My IDP</Link>} /></div>
  }
  return (
    <div className="page">
      <PrintBar backTo={`/idp/${idp.id}`} backLabel="Back to IDP" docLabel={`CY ${idp.year} IDP`} />
      <IdpDocument idp={idp} />
    </div>
  )
}

export function PrintTranscript() {
  return (
    <div className="page">
      <PrintBar backTo="/records" backLabel="Back to records" docLabel="L&D transcript" />
      <TranscriptDocument />
    </div>
  )
}
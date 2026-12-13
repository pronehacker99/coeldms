import React from 'react'
import { Link, useParams } from 'react-router-dom'
import { useApp } from '../store/store.jsx'
import { Icon, Banner, EmptyState, PageHead } from '../components/ui.jsx'
import { PermitDocument } from './PrintDocs.jsx'
import { fmtDate, today } from '../lib/rules.js'

// ── L&D Permit view (FR-022, FR-023 · Figure 5.10) ────────────────────────────
export default function Permit() {
  const { appId } = useParams()
  const { data, my } = useApp()
  const app = my.apps.find((a) => a.id === appId)
  const permit = data.permits.find((p) => p.applicationId === appId)

  if (!app) {
    return <EmptyState icon="lock" title="Application not found"
      body="This application does not exist or belongs to another employee."
      action={<Link className="btn btn-primary" to="/applications">My Applications</Link>} />
  }
  if (!permit) {
    return (
      <div>
        <PageHead crumbs={[{ label: 'My Applications', to: '/applications' }, { label: 'Permit' }]} title="L&D Permit" />
        <EmptyState icon="award" title="No permit issued yet"
          body={`A permit is generated automatically once the Chancellor grants final approval. ${app.ref || 'This application'} is currently ${app.state === 'InReview' ? `at Stage ${app.stage} of 5` : app.state.toLowerCase()}.`}
          action={<Link className="btn btn-primary" to={`/applications/${app.id}`}>Track application</Link>} />
      </div>
    )
  }

  const record = my.records.find((r) => r.applicationId === app.id)
  const due = permit.dueDate
  const overdue = !record?.lap && today() > due

  return (
    <div>
      <PageHead crumbs={[{ label: 'My Applications', to: '/applications' }, { label: app.ref }, { label: 'Permit' }]}
        title="Official L&D Authority to Attend"
        sub={`Permit ${permit.no} · issued ${fmtDate(permit.issuedAt.slice(0, 10))} after full five-stage approval.`}
        actions={<>
          <Link className="btn btn-ghost" to={`/applications/${app.id}`}><Icon name="apps" size={16} /> Application</Link>
          <Link className="btn btn-primary" to={`/print/permit/${app.id}`}><Icon name="download" size={16} /> Download PDF</Link>
        </>} />

      {overdue && (
        <Banner tone="danger" icon="clock" title={`Post-training requirements overdue — LAP was due ${fmtDate(due)}.`}
          action={<Link className="btn btn-danger btn-sm" to="/records">Submit LAP now</Link>}>
          Upload your certificate and submit the Learning Action Plan to clear the flag.
        </Banner>
      )}
      {!overdue && !record?.lap && app.end >= today() && (
        <Banner tone="info" icon="info" title={`LAP and certificate will be due ${fmtDate(due)} — five days after the activity ends.`}>
          Keep this permit for your official-time attendance.
        </Banner>
      )}
      {record?.lap && (
        <Banner tone="success" icon="checkCircle" title="Post-training LAP submitted.">
          {record.certificate?.state === 'Verified'
            ? `Certificate verified — ${record.hours} h credited to your annual target.`
            : 'Upload the certificate of participation so the OHRM L&D Unit can verify your hours.'}
        </Banner>
      )}

      <PermitDocument app={app} permit={permit} />
    </div>
  )
}
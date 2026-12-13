import React from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../store/store.jsx'
import { Icon, Chip, Banner, ProgressRing, LevelBar, EmptyState } from '../components/ui.jsx'
import { fmtDate, fmtRange, fmtDateTime, lapDueDate, today, ANNUAL_HOUR_TARGET, reservedHours, fmtHours, STAGES } from '../lib/rules.js'

export default function Dashboard() {
  const { data, employee, my, syncing, retrySync } = useApp()
  const year = new Date().getFullYear()
  const unit = data.units.find((u) => u.id === employee.unitId)
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const lastUpdate = (a) => (a.stages?.length ? a.stages[a.stages.length - 1].at : a.submittedAt)

  // ── FR-008: sync failure is never presented as valid zero data ──
  if (data.sync.failed || syncing) {
    return (
      <div className="stack enter">
        <div className="greet-head">
          <div>
            <h1>{greet}, {employee.name.split(' ')[0]}.</h1>
            <p className="greet-sub">{employee.position} · {unit?.name}</p>
          </div>
        </div>
        <div className="card">
          {syncing ? (
            <div className="loading-pane">
              <span className="spinner" />
              <p>Re-syncing with OHRM records…</p>
            </div>
          ) : (
            <div className="loading-pane">
              <span className="empty-icon" style={{ background: 'var(--danger-bg)', color: 'var(--danger)', borderColor: '#ecc4bd' }}>
                <Icon name="alert" size={30} />
              </span>
              <h3>Data sync failed</h3>
              <p style={{ maxWidth: 460, textAlign: 'center' }}>
                COELDMS could not reach the OHRM records service, so your dashboard figures are <b>not shown</b> to
                avoid displaying stale or zero data. Last successful sync: <b>{fmtDateTime(data.sync.lastSync)}</b>.
              </p>
              <button className="btn btn-primary" onClick={retrySync}><Icon name="refresh" size={16} /> Retry sync</button>
            </div>
          )}
        </div>
      </div>
    )
  }

  const idp = my.idps.find((p) => p.year === year)
  const approvedIdp = idp?.state === 'Approved' ? idp : null
  const activeApps = my.apps.filter((a) => ['InReview', 'Returned'].includes(a.state))
  const returnedApps = my.apps.filter((a) => a.state === 'Returned')
  const upcoming = data.activities
    .filter((a) => a.status !== 'Cancelled' && a.end >= today())
    .filter((a) => my.apps.some((x) => x.activityId === a.id && ['InReview', 'Approved'].includes(x.state)))
    .sort((a, b) => a.start.localeCompare(b.start))
  const myRecords = my.records.filter((r) => r.completionDate.startsWith(String(year)))
  const verifiedHours = myRecords.filter((r) => r.certificate?.state === 'Verified').reduce((s, r) => s + Number(r.hours), 0)
  const completedHours = myRecords.reduce((s, r) => s + Number(r.hours), 0)
  const overdueLaps = my.records.filter((r) => !r.lap && lapDueDate(r.completionDate) < today())
  const reserved = approvedIdp ? reservedHours(my.apps, approvedIdp.id) : 0
  const unread = my.notifs.filter((n) => !n.read)

  const idpChip = !idp ? 'Missing' : idp.state

  return (
    <div className="stack">
      <div className="greet-head enter">
        <div>
          <h1>{greet}, {employee.name.split(' ')[0]}.</h1>
          <p className="greet-sub">
            {employee.position} · {unit?.name}
            <span style={{ marginLeft: 10 }}><Chip status={idpChip}>{!idp ? 'No IDP' : `IDP ${idp.state}`}</Chip></span>
          </p>
        </div>
        <div className="row" style={{ gap: 14 }}>
          <div style={{ textAlign: 'right' }}>
            <b style={{ fontSize: 13 }}>Annual L&D target</b>
            <p className="small muted" style={{ maxWidth: 170, marginTop: 3 }}>Verified hours count after L&D Unit certificate verification</p>
          </div>
          <ProgressRing value={verifiedHours} max={ANNUAL_HOUR_TARGET} />
        </div>
      </div>

      {/* Action-state banners (FR-008) */}
      {!idp && (
        <Banner tone="gold" icon="plan" title={`No ${year} IDP on file — L&D applications are locked.`}
          action={<Link className="btn btn-gold btn-sm" to="/idp/new"><Icon name="plus" size={15} /> Create my IDP</Link>}>
          Build your annual plan from your IPCR competency gaps (up to 5 competencies, 40 hours). The OHRM L&D Unit reviews it before you can apply.
        </Banner>
      )}
      {idp?.state === 'Returned' && (
        <Banner tone="danger" icon="undo" title="Your IDP was returned with remarks — applications stay locked until resubmission."
          action={<Link className="btn btn-danger btn-sm" to={`/idp/${idp.id}`}><Icon name="edit" size={15} /> Revise & resubmit</Link>}>
          Reviewer: {idp.remarks ? idp.remarks.slice(0, 140) + (idp.remarks.length > 140 ? '…' : '') : ''}
        </Banner>
      )}
      {idp?.state === 'Submitted' && (
        <Banner tone="info" icon="clock" title="Your IDP is with the OHRM L&D Unit for review."
          action={<Link className="btn btn-ghost btn-sm" to={`/idp/${idp.id}`}>View IDP</Link>}>
          Submitted {fmtDate(idp.submittedAt?.slice(0, 10))}. Applications unlock once the plan is approved.
        </Banner>
      )}
      {idp?.state === 'Draft' && (
        <Banner tone="warn" icon="edit" title="You have an IDP draft in progress."
          action={<Link className="btn btn-gold btn-sm" to={`/idp/${idp.id}/edit`}>Continue draft</Link>}>
          Finish and submit your plan to unlock L&D applications for {year}.
        </Banner>
      )}
      {overdueLaps.length > 0 && (
        <Banner tone="danger" icon="alert" title={`${overdueLaps.length} Learning Action Plan${overdueLaps.length > 1 ? 's are' : ' is'} overdue.`}
          action={<Link className="btn btn-danger btn-sm" to="/records"><Icon name="send" size={15} /> Submit LAP now</Link>}>
          “{overdueLaps[0].title}” was due {fmtDate(lapDueDate(overdueLaps[0].completionDate))}. Late submissions are recorded as Overdue.
        </Banner>
      )}
      {returnedApps.length > 0 && (
        <Banner tone="warn" icon="undo" title={`${returnedApps.length} application${returnedApps.length > 1 ? 's were' : ' was'} returned with remarks.`}
          action={<Link className="btn btn-ghost btn-sm" to={`/applications/${returnedApps[0].id}`}>Revise & resubmit</Link>}>
          {returnedApps[0].ref} · {returnedApps[0].title}
        </Banner>
      )}

      {/* Summary stats (FR-006) */}
      <div className="grid grid-4">
        <div className="stat enter enter-1" style={{ '--stat-accent': 'var(--navy)' }}>
          <span className="stat-label"><Icon name="plan" size={15} /> Active IDP</span>
          <div className="stat-value" style={{ fontSize: 22, marginTop: 10 }}><Chip status={idpChip}>{!idp ? 'No IDP' : idp.state}</Chip></div>
          <p className="stat-foot">{idp ? `${idp.competencies.length} competencies · ${idp.competencies.reduce((s, c) => s + Number(c.hours), 0)} h planned${approvedIdp ? ` · ${ANNUAL_HOUR_TARGET - reserved} h available` : ''}` : 'Create your annual plan'}</p>
        </div>
        <div className="stat enter enter-2" style={{ '--stat-accent': 'var(--warn)' }}>
          <span className="stat-label"><Icon name="apps" size={15} /> Active applications</span>
          <div className="stat-value">{activeApps.length}</div>
          <p className="stat-foot">{my.apps.filter((a) => a.state === 'InReview').length} in review · {returnedApps.length} returned</p>
        </div>
        <div className="stat enter enter-3" style={{ '--stat-accent': 'var(--info)' }}>
          <span className="stat-label"><Icon name="calendar" size={15} /> Upcoming trainings</span>
          <div className="stat-value">{upcoming.length}</div>
          <p className="stat-foot">{upcoming[0] ? `Next: ${fmtDate(upcoming[0].start)}` : 'No scheduled sessions yet'}</p>
        </div>
        <div className="stat enter enter-4" style={{ '--stat-accent': 'var(--success)' }}>
          <span className="stat-label"><Icon name="award" size={15} /> L&D hours completed</span>
          <div className="stat-value">{completedHours}<small> / {ANNUAL_HOUR_TARGET} h</small></div>
          <p className="stat-foot">{verifiedHours} h verified · {completedHours - verifiedHours} h awaiting verification</p>
        </div>
      </div>

      <div className="grid grid-2">
        {/* Competency progress */}
        <section className="card enter enter-2">
          <div className="card-title">
            <h2><Icon name="plan" size={18} /> Competency progress</h2>
            {idp && <Link className="link-btn" to={`/idp/${idp.id}`}>View IDP</Link>}
          </div>
          {!idp && <EmptyState icon="plan" title="No competency gaps on file" body="Your IPCR competency gaps appear here once you create your IDP." action={<Link className="btn btn-primary btn-sm" to="/idp/new">Create IDP</Link>} />}
          {idp && (
            <div>
              {idp.competencies.map((c) => (
                <div className="list-item" key={c.id}>
                  <div className="li-body">
                    <b>{c.name}</b>
                    <small>{c.category} · {c.intervention} · {c.quarter} {idp.year}</small>
                  </div>
                  <LevelBar current={c.current} target={c.target} />
                </div>
              ))}
              <p className="small muted mt">Solid = current level · striped = target level (1 Basic → 5 Expert)</p>
            </div>
          )}
        </section>

        {/* Upcoming activities */}
        <section className="card enter enter-3">
          <div className="card-title">
            <h2><Icon name="calendar" size={18} /> Upcoming activities</h2>
            <Link className="link-btn" to="/calendar">Open calendar</Link>
          </div>
          {upcoming.length === 0 && <EmptyState icon="calendar" title="Nothing scheduled" body="Sessions you are approved or in-review for will appear here." />}
          {upcoming.slice(0, 4).map((a) => (
            <div className="list-item" key={a.id}>
              <span className="date-block">
                <b>{new Date(a.start + 'T00:00:00').getDate()}</b>
                <small>{new Date(a.start + 'T00:00:00').toLocaleDateString('en-PH', { month: 'short' })}</small>
              </span>
              <div className="li-body">
                <b>{a.title}</b>
                <small>{a.type} · {a.provider} · {a.venue || 'Venue TBA'}</small>
              </div>
              <Chip status="Scheduled">{fmtHours(a.hours)}</Chip>
            </div>
          ))}
        </section>
      </div>

      {/* Application summaries — tracking table (Figma: My Applications) */}
      <section className="card enter enter-3">
        <div className="card-title">
          <h2><Icon name="apps" size={18} /> My applications</h2>
          <Link className="link-btn" to="/applications">View all</Link>
        </div>
        {my.apps.filter((a) => a.state !== 'Draft').length === 0 && (
          <EmptyState icon="send" title="No applications yet"
            body={approvedIdp ? 'Apply for an L&D activity linked to your approved IDP.' : 'Applications unlock after your IDP is approved.'}
            action={approvedIdp ? <Link className="btn btn-primary btn-sm" to="/apply">Apply for L&D</Link> : null} />
        )}
        {my.apps.filter((a) => a.state !== 'Draft').length > 0 && (
          <div className="table-wrap" style={{ border: 0, boxShadow: 'none', borderRadius: 0 }}>
            <table className="tbl">
              <thead>
                <tr><th>Tracking no.</th><th>Activity</th><th>Current stage</th><th>Updated</th><th>Status</th><th aria-label="Action" /></tr>
              </thead>
              <tbody>
                {my.apps.filter((a) => a.state !== 'Draft').slice(0, 4).map((a) => (
                  <tr key={a.id}>
                    <td><span className="t-ref">{a.ref}</span></td>
                    <td><b>{a.title}</b><br /><small className="muted">{fmtRange(a.start, a.end)} · {fmtHours(a.hours)}</small></td>
                    <td>{a.state === 'InReview' ? `${STAGES[a.stage - 1].label} · ${a.stage}/5` : a.state === 'Approved' ? 'Route completed' : a.state === 'Returned' ? `Returned at stage ${a.stage}` : '—'}</td>
                    <td className="muted">{fmtDate(lastUpdate(a)?.slice(0, 10))}</td>
                    <td><Chip status={a.state}>{a.state === 'InReview' ? 'In review' : a.state}</Chip></td>
                    <td><Link className="link-btn" to={`/applications/${a.id}`}>View</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Notifications */}
      <section className="card enter enter-4">
        <div className="card-title">
          <h2><Icon name="bell" size={18} /> Notifications</h2>
          {unread.length > 0 && <Chip status="Returned">{unread.length} unread</Chip>}
        </div>
        {my.notifs.length === 0 && <EmptyState icon="bell" title="All quiet" body="Approval events, IDP decisions, and LAP reminders will appear here." />}
        {my.notifs.slice(0, 4).map((n) => (
          <div className="list-item" key={n.id}>
            <div className="li-body">
              <b style={{ fontWeight: n.read ? 500 : 700 }}>{n.message}</b>
              <small>{fmtDateTime(n.createdAt)} · {n.category}{n.emailSent ? ' · email sent' : ''}</small>
            </div>
            {!n.read && <i style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--gold)', flex: 'none' }} />}
          </div>
        ))}
      </section>
    </div>
  )
}
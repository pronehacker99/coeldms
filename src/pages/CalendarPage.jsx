import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../store/store.jsx'
import { Icon, Chip, Modal, Field, PageHead } from '../components/ui.jsx'
import {
  ACTIVITY_TYPES, toISODate, today, fmtRange, fmtHours,
  sessionsToCSV, downloadText,
} from '../lib/rules.js'

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const statusOf = (a) =>
  a.status === 'Cancelled' ? 'Cancelled' : a.end < today() ? 'Completed' : a.start <= today() ? 'Ongoing' : 'Upcoming'
const EV_CLASS = { Upcoming: 'cal-ev-upcoming', Ongoing: 'cal-ev-ongoing', Completed: 'cal-ev-completed', Cancelled: 'cal-ev-cancelled' }
const LEGEND_COLOR = { Upcoming: 'var(--info)', Ongoing: 'var(--gold-deep)', Completed: 'var(--success)', Cancelled: 'var(--danger)' }

const blankSession = () => ({ title: '', type: 'Training', provider: 'OHRM L&D Unit', scope: 'OHRM', unitId: '', start: '', end: '', hours: '', venue: '' })

// ── Training calendar (FR-024, FR-025 · Figure 5.11) ─────────────────────────
export default function CalendarPage() {
  const { data, account, my, addActivity, cancelActivity, toast } = useApp()
  const now = new Date()
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [filter, setFilter] = useState('All')
  const [selected, setSelected] = useState(null)
  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState(blankSession())
  const canMaintain = account.role === 'LDUnit' || account.role === 'Admin'

  const mineIds = useMemo(() => new Set(my.apps.filter((a) => ['InReview', 'Approved'].includes(a.state) && a.activityId).map((a) => a.activityId)), [my.apps])
  const sessions = useMemo(() => data.activities.filter((a) => {
    if (filter === 'Mine') return mineIds.has(a.id)
    if (filter === 'OHRM') return a.scope === 'OHRM'
    if (filter === 'CollegeUnit') return a.scope === 'CollegeUnit'
    return true
  }), [data.activities, filter, mineIds])

  const shift = (n) => setYm(({ y, m }) => {
    const d = new Date(y, m + n, 1)
    return { y: d.getFullYear(), m: d.getMonth() }
  })
  const first = new Date(ym.y, ym.m, 1)
  const cells = Array.from({ length: 42 }, (_, i) => toISODate(new Date(ym.y, ym.m, 1 - first.getDay() + i)))
  const monthSessions = sessions
    .filter((a) => a.start.slice(0, 7) === `${ym.y}-${String(ym.m + 1).padStart(2, '0')}` || a.end.slice(0, 7) === `${ym.y}-${String(ym.m + 1).padStart(2, '0')}`)
    .sort((a, b) => a.start.localeCompare(b.start))
  const eventsOn = (iso) => sessions.filter((a) => a.start <= iso && iso <= a.end)

  const exportCSV = () => {
    downloadText(`coeldms-training-calendar-${ym.y}-${String(ym.m + 1).padStart(2, '0')}.csv`, sessionsToCSV(sessions), 'text/csv')
    toast('success', `Exported ${sessions.length} sessions to CSV.`)
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const doAdd = () => {
    const res = addActivity({ ...form, title: form.title.trim(), provider: form.provider.trim(), venue: form.venue.trim(), unitId: form.scope === 'CollegeUnit' ? form.unitId : 'u1' })
    if (res.error) { toast('error', res.error); return }
    toast('success', 'Session posted to the training calendar. Employees were notified.')
    setAddOpen(false); setForm(blankSession())
  }

  const sel = selected ? data.activities.find((a) => a.id === selected) : null
  const selStatus = sel ? statusOf(sel) : null
  const selApp = sel ? my.apps.find((a) => a.activityId === sel.id) : null

  return (
    <div>
      <PageHead crumbs={[{ label: 'Training Calendar' }]} title="Training Calendar"
        sub="L&D sessions posted by the OHRM L&D Unit and colleges/units. Sessions you applied for are outlined in navy."
        actions={<>
          <button className="btn btn-ghost" onClick={exportCSV}><Icon name="download" size={16} /> Export CSV</button>
          {canMaintain && <button className="btn btn-primary" onClick={() => setAddOpen(true)}><Icon name="plus" size={16} /> Add session</button>}
        </>} />

      <div className="row spread mb">
        <div className="row">
          <button className="icon-btn topbar-icon" onClick={() => shift(-1)} aria-label="Previous month"><Icon name="chevL" /></button>
          <h2 style={{ minWidth: 190, textAlign: 'center' }}>{MONTHS[ym.m]} {ym.y}</h2>
          <button className="icon-btn topbar-icon" onClick={() => shift(1)} aria-label="Next month"><Icon name="chevR" /></button>
          <button className="btn btn-ghost btn-sm" onClick={() => setYm({ y: now.getFullYear(), m: now.getMonth() })}>Today</button>
        </div>
        <div className="seg" role="group" aria-label="Filter sessions">
          {[['All', 'All sessions'], ['Mine', 'My scheduled'], ['OHRM', 'OHRM'], ['CollegeUnit', 'College / Unit']].map(([k, label]) => (
            <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="cal-layout">
        <section className="card enter" style={{ padding: 14 }}>
          <div className="cal-grid mb" style={{ marginBottom: 6 }}>
            {DOW.map((d) => <span className="cal-dow" key={d}>{d}</span>)}
          </div>
          <div className="cal-grid">
            {cells.map((iso) => {
              const inMonth = Number(iso.slice(5, 7)) === ym.m + 1
              const evs = eventsOn(iso)
              return (
                <div key={iso} className={`cal-cell ${inMonth ? '' : 'cal-out'} ${iso === today() ? 'cal-today' : ''}`}>
                  <span className="cal-num">{Number(iso.slice(8, 10))}</span>
                  {evs.slice(0, 3).map((a) => (
                    <button key={a.id} className={`cal-event ${EV_CLASS[statusOf(a)]} ${mineIds.has(a.id) ? 'cal-ev-mine' : ''}`}
                      onClick={() => setSelected(a.id)} title={a.title}>
                      {a.title}
                    </button>
                  ))}
                  {evs.length > 3 && <small className="muted" style={{ fontSize: 10 }}>+{evs.length - 3} more</small>}
                </div>
              )
            })}
          </div>
          <div className="cal-legend mt">
            {Object.entries(LEGEND_COLOR).map(([s, c]) => <span key={s}><i style={{ background: c }} />{s}</span>)}
            <span><i style={{ background: 'var(--surface)', boxShadow: 'inset 0 0 0 1.5px var(--navy)' }} />My scheduled</span>
          </div>
        </section>

        <aside className="card enter enter-1">
          <div className="card-title"><h2><Icon name="calendar" size={17} /> Sessions in {MONTHS[ym.m]}</h2></div>
          {monthSessions.length === 0 && <p className="small muted">No sessions match this month and filter. Try another month or “All sessions”.</p>}
          <div className="stack" style={{ gap: 9 }}>
            {monthSessions.map((a) => {
              const st = statusOf(a)
              return (
                <button key={a.id} className="session-item" style={{ cursor: 'pointer', textAlign: 'left', borderLeftColor: LEGEND_COLOR[st], font: 'inherit' }} onClick={() => setSelected(a.id)}>
                  <div className="row spread" style={{ gap: 6 }}>
                    <b>{a.title}</b>
                    <Chip status={st === 'Upcoming' ? 'Scheduled' : st}>{st}</Chip>
                  </div>
                  <small>{fmtRange(a.start, a.end)} · {fmtHours(a.hours)} · {a.scope === 'OHRM' ? 'OHRM' : 'College/Unit'}</small>
                  {mineIds.has(a.id) && <small style={{ color: 'var(--navy)', fontWeight: 700 }}>You applied for this session</small>}
                </button>
              )
            })}
          </div>
        </aside>
      </div>

      {/* Session detail */}
      <Modal open={!!sel} onClose={() => setSelected(null)} title={sel?.title || ''}
        footer={<>
          {canMaintain && sel && (
            <button className={`btn ${sel.status === 'Cancelled' ? 'btn-success' : 'btn-danger'}`}
              onClick={() => { cancelActivity(sel.id); toast('success', sel.status === 'Cancelled' ? 'Session restored to the calendar.' : 'Session cancelled. Affected employees can revise their applications.') }}>
              <Icon name={sel.status === 'Cancelled' ? 'refresh' : 'x'} size={15} /> {sel.status === 'Cancelled' ? 'Restore session' : 'Cancel session'}
            </button>
          )}
          {account.role === 'Employee' && sel && selStatus === 'Upcoming' && (
            <Link className="btn btn-primary" to={`/apply?activity=${sel.id}`} onClick={() => setSelected(null)}>
              <Icon name="send" size={15} /> Apply for this session
            </Link>
          )}
          <button className="btn btn-ghost" onClick={() => setSelected(null)}>Close</button>
        </>}>
        {sel && (
          <div>
            <div className="row mb">
              <Chip status={selStatus === 'Upcoming' ? 'Scheduled' : selStatus}>{selStatus}</Chip>
              <Chip status={sel.scope === 'OHRM' ? 'LDUnit' : 'OfficeHead'}>{sel.scope === 'OHRM' ? 'OHRM-hosted' : 'College / Unit'}</Chip>
              {mineIds.has(sel.id) && <Chip status="Approved">My scheduled</Chip>}
            </div>
            <dl className="kv">
              <dt>Type</dt><dd>{sel.type}</dd>
              <dt>Provider</dt><dd>{sel.provider}</dd>
              <dt>Schedule</dt><dd>{fmtRange(sel.start, sel.end)}</dd>
              <dt>Learning hours</dt><dd>{fmtHours(sel.hours)}</dd>
              <dt>Venue</dt><dd>{sel.venue || 'To be announced'}</dd>
              {sel.scope === 'CollegeUnit' && <><dt>Host unit</dt><dd>{data.units.find((u) => u.id === sel.unitId)?.name || '—'}</dd></>}
            </dl>
            {selApp && (
              <p className="small mt">
                Your application <Link to={`/applications/${selApp.id}`} onClick={() => setSelected(null)}><b>{selApp.ref || 'draft'}</b></Link> is linked to this session ({selApp.state === 'InReview' ? `Stage ${selApp.stage} of 5` : selApp.state}).
              </p>
            )}
            {selStatus === 'Cancelled' && <p className="small mt" style={{ color: 'var(--danger)' }}>This session was cancelled by the OHRM L&D Unit.</p>}
          </div>
        )}
      </Modal>

      {/* Add session (L&D Unit / Admin) */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Post a training session" wide
        footer={<>
          <button className="btn btn-ghost" onClick={() => setAddOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={doAdd}><Icon name="plus" size={15} /> Post session</button>
        </>}>
        <div className="form-grid">
          <Field label="Session title" required className="span-2">
            <input value={form.title} onChange={set('title')} placeholder="e.g., Advanced Spreadsheet Training" />
          </Field>
          <Field label="Type" required>
            <select value={form.type} onChange={set('type')}>{ACTIVITY_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          </Field>
          <Field label="Provider / organizer" required>
            <input value={form.provider} onChange={set('provider')} />
          </Field>
          <Field label="Host" required>
            <select value={form.scope} onChange={set('scope')}>
              <option value="OHRM">OHRM (university-wide)</option>
              <option value="CollegeUnit">College / Unit</option>
            </select>
          </Field>
          {form.scope === 'CollegeUnit' && (
            <Field label="Host office / college" required>
              <select value={form.unitId} onChange={set('unitId')}>
                <option value="">Select…</option>
                {data.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </Field>
          )}
          <Field label="Start date" required><input type="date" value={form.start} onChange={set('start')} /></Field>
          <Field label="End date" required><input type="date" value={form.end} min={form.start} onChange={set('end')} /></Field>
          <Field label="Learning hours" required><input type="number" min="0.5" step="0.5" value={form.hours} onChange={set('hours')} /></Field>
          <Field label="Venue"><input value={form.venue} onChange={set('venue')} placeholder="e.g., MSU Naawan AVR" /></Field>
        </div>
        <p className="small muted mt">Posting a session notifies all active employees (Calendar notifications can be muted in Profile).</p>
      </Modal>
    </div>
  )
}
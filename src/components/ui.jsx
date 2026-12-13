import React, { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { STAGES, fmtDate, LEVEL_LABELS } from '../lib/rules.js'
import { useApp } from '../store/store.jsx'

// ── Inline icon set (24×24 stroke) ────────────────────────────────────────────
const PATHS = {
  dashboard: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z',
  plan: 'M12 3v3m0 12v3m9-9h-3M6 12H3m13.5-6.5-2 2m-7 7-2 2m11 0-2-2m-7-7-2-2M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  send: 'M21 3 10.5 13.5M21 3l-7 18-3.5-7.5L3 10z',
  apps: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  calendar: 'M7 3v3m10-3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  records: 'M4 7h16v13H4zM4 7l2-4h12l2 4M9.5 12h5',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 8a8 8 0 0 1 16 0',
  shield: 'M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6zM8.8 12l2.2 2.2 4.2-4.4',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8-3a8 8 0 0 1-.2 1.8l2 1.6-2 3.4-2.4-1a8 8 0 0 1-3.1 1.8L14 21h-4l-.3-2.4a8 8 0 0 1-3.1-1.8l-2.4 1-2-3.4 2-1.6A8 8 0 0 1 4 12a8 8 0 0 1 .2-1.8l-2-1.6 2-3.4 2.4 1a8 8 0 0 1 3.1-1.8L10 3h4l.3 2.4a8 8 0 0 1 3.1 1.8l2.4-1 2 3.4-2 1.6c.13.59.2 1.19.2 1.8z',
  bell: 'M18 9a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7m-4.3 10a2 2 0 0 1-3.4 0',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm9 2-4.5-4.5',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9',
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M18 6 6 18',
  chevL: 'M15 6l-6 6 6 6',
  chevR: 'M9 6l6 6-6 6',
  chevD: 'M6 9l6 6 6-6',
  upload: 'M12 16V4m0 0 4 4m-4-4L8 8M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  download: 'M12 4v12m0 0 4-4m-4 4-4-4M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2',
  file: 'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zm0 0v5h5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-13v5l3 3',
  alert: 'M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  check: 'M5 13l4 4L19 7',
  checkCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm-3.5-9 2.5 2.5 5-5',
  lock: 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  edit: 'M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z',
  trash: 'M3 6h18M8 6V4h8v2m1 0-1 15H8L7 6',
  flask: 'M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2.2h12.4a1.5 1.5 0 0 0 1.3-2.2L14 9V3M7.5 15h9',
  arrowR: 'M4 12h16m0 0-6-6m6 6-6 6',
  printer: 'M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2m-12-3h12v7H6z',
  mail: 'M3 5h18v14H3zm0 1 9 7 9-7',
  phone: 'M5 3h4l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z',
  building: 'M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16m-11 0h16m-5 0v-8h5v8M8 8h3m-3 4h3m-3 4h3',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zm-3.5-1.5L7 22l5-3 5 3-1.5-8.5',
  refresh: 'M21 12a9 9 0 1 1-2.6-6.3M21 3v6h-6',
  filter: 'M3 5h18l-7 8v6l-4 2v-8z',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-13h.01M12 11v6',
  external: 'M14 4h6v6m0-6L10 14M11 5H5v14h14v-6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
}

export function Icon({ name, size = 18, className = '' }) {
  return (
    <svg className={'icon ' + className} width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name] || PATHS.info} />
    </svg>
  )
}

// ── Status chips (NFR-001 consistent status colors) ───────────────────────────
const CHIP_MAP = {
  Draft: 'neutral', Submitted: 'info', InReview: 'warn', Approved: 'success', Returned: 'danger',
  Withdrawn: 'neutral', Verified: 'success', Pending: 'warn', OnTime: 'success', Overdue: 'danger',
  Scheduled: 'info', Cancelled: 'danger', Completed: 'success', Ongoing: 'gold',
  Core: 'info', Functional: 'teal', Leadership: 'violet',
  Employee: 'neutral', OfficeHead: 'teal', LDUnit: 'gold', OVCAA_OVCFA: 'violet', Chancellor: 'navy', Admin: 'neutral',
  Missing: 'neutral', Endorsed: 'success',
}
export const chipTone = (s) => CHIP_MAP[s] || 'neutral'
export function Chip({ status, children, dot = true }) {
  return <span className={`chip chip-${chipTone(status)}`}>{dot && <i className="chip-dot" />}{children || status}</span>
}

export const ROLE_LABELS = {
  Employee: 'Employee', OfficeHead: 'Office Head', LDUnit: 'OHRM L&D Unit',
  OVCAA_OVCFA: 'OVCAA / OVCFA', Chancellor: 'Chancellor', Admin: 'Administrator',
}

// ── Avatar ────────────────────────────────────────────────────────────────────
export function Avatar({ employee, size = 38 }) {
  const initials = (employee?.name || '?').split(' ').filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  return employee?.photo
    ? <img className="avatar" style={{ width: size, height: size }} src={employee.photo} alt={employee.name} />
    : <span className="avatar avatar-fallback" style={{ width: size, height: size, fontSize: size * 0.36 }}>{initials}</span>
}

// ── Modal ─────────────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, wide = false, footer }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close dialog"><Icon name="x" /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmModal({ open, onClose, onConfirm, title, body, confirmLabel = 'Confirm', danger = false }) {
  return (
    <Modal open={open} onClose={onClose} title={title}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</button>
      </>}>
      <p className="confirm-body">{body}</p>
    </Modal>
  )
}

// ── Empty state ───────────────────────────────────────────────────────────────
export function EmptyState({ icon = 'records', title, body, action }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name={icon} size={30} /></span>
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {action}
    </div>
  )
}

// ── Banner (dashboard action states, FR-008) ──────────────────────────────────
export function Banner({ tone = 'info', icon = 'info', title, children, action }) {
  return (
    <div className={`banner banner-${tone}`} role="status">
      <Icon name={icon} size={22} className="banner-icon" />
      <div className="banner-text"><strong>{title}</strong>{children && <span>{children}</span>}</div>
      {action && <div className="banner-action">{action}</div>}
    </div>
  )
}

// ── Field wrapper with error (NFR-002) ────────────────────────────────────────
export function Field({ label, error, hint, required, children, className = '' }) {
  return (
    <label className={`field ${error ? 'field-error' : ''} ${className}`}>
      <span className="field-label">{label}{required && <em className="req">*</em>}</span>
      {children}
      {error ? <span className="field-msg" role="alert">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  )
}

// ── Five-stage route tracker (FR-017 / FR-019) ────────────────────────────────
export function StageTracker({ app, compact = false }) {
  const current = app.state === 'InReview' ? app.stage : null
  return (
    <ol className={`stage-tracker ${compact ? 'stage-compact' : ''}`} aria-label="Five-stage approval route">
      {STAGES.map((s) => {
        const rec = app.stages[s.seq - 1]
        const done = rec?.decision === 'Endorsed' || rec?.decision === 'Approved'
        const returned = rec?.decision === 'Returned'
        const withdrawn = app.state === 'Withdrawn'
        const cls = returned ? 'st-returned' : done ? 'st-done' : current === s.seq ? 'st-current' : withdrawn ? 'st-dead' : 'st-wait'
        return (
          <li key={s.seq} className={`stage ${cls}`}>
            <span className="stage-node">
              {done ? <Icon name="check" size={13} /> : returned ? <Icon name="undo" size={13} /> : s.seq}
            </span>
            <span className="stage-meta">
              <b>{s.label}</b>
              {!compact && <small>{rec?.at ? `${rec.decision} · ${fmtDate(rec.at.slice(0, 10))}` : current === s.seq ? 'In review now' : s.hint}</small>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

// ── Progress ring (40-hour target) ────────────────────────────────────────────
export function ProgressRing({ value, max = 40, size = 108, label = 'verified h' }) {
  const pct = Math.min(1, max ? value / max : 0)
  const r = (size - 14) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" strokeWidth="9" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-fill" strokeWidth="9" fill="none"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span className="ring-text"><b>{value}</b><small>/ {max} {label}</small></span>
    </div>
  )
}

// ── Competency level bar (current vs target) ──────────────────────────────────
export function LevelBar({ current, target }) {
  return (
    <div className="levelbar" title={`Current ${current} (${LEVEL_LABELS[current]}) → Target ${target} (${LEVEL_LABELS[target]})`}>
      {[1, 2, 3, 4, 5].map((l) => (
        <i key={l} className={l <= current ? 'lv-current' : l <= target ? 'lv-target' : ''} />
      ))}
      <span className="levelbar-txt">{current} → {target}</span>
    </div>
  )
}

// ── Toast host ────────────────────────────────────────────────────────────────
export function Toasts() {
  const { toasts } = useApp()
  return (
    <div className="toast-host" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.kind}`}>
          <Icon name={t.kind === 'success' ? 'checkCircle' : t.kind === 'error' ? 'alert' : 'info'} size={18} />
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  )
}

// ── Page header with breadcrumbs ──────────────────────────────────────────────
export function PageHead({ crumbs = [], title, sub, actions }) {
  return (
    <div className="page-head">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/">COELDMS</Link>
        {crumbs.map((c, i) => (
          <React.Fragment key={i}>
            <Icon name="chevR" size={12} />
            {c.to ? <Link to={c.to}>{c.label}</Link> : <span>{c.label}</span>}
          </React.Fragment>
        ))}
      </nav>
      <div className="page-head-row">
        <div>
          <h1>{title}</h1>
          {sub && <p className="page-sub">{sub}</p>}
        </div>
        {actions && <div className="page-actions">{actions}</div>}
      </div>
    </div>
  )
}

export function FileChip({ doc, onRemove }) {
  if (!doc) return null
  return (
    <span className="file-chip">
      <Icon name="file" size={15} />
      <span className="file-name">{doc.name}</span>
      <small>{(doc.size / 1024).toFixed(0)} KB</small>
      {onRemove && <button className="icon-btn icon-btn-xs" onClick={onRemove} aria-label="Remove file"><Icon name="x" size={13} /></button>}
    </span>
  )
}
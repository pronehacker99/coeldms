import React, { useEffect, useRef, useState } from 'react'
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom'
import { useApp } from '../store/store.jsx'
import { Icon, Avatar, Chip, ROLE_LABELS } from './ui.jsx'
import { fmtDateTime, STAGES } from '../lib/rules.js'

const NAV = {
  Employee: [
    { to: '/', icon: 'dashboard', label: 'Dashboard', end: true },
    { to: '/idp', icon: 'plan', label: 'My IDP' },
    { to: '/apply', icon: 'send', label: 'Apply for L&D' },
    { to: '/applications', icon: 'apps', label: 'My Applications' },
    { to: '/calendar', icon: 'calendar', label: 'Training Calendar' },
    { to: '/records', icon: 'records', label: 'My Records' },
    { to: '/profile', icon: 'user', label: 'Profile' },
  ],
  Reviewer: [
    { to: '/review', icon: 'shield', label: 'Review Queue', end: true },
    { to: '/calendar', icon: 'calendar', label: 'Training Calendar' },
    { to: '/profile', icon: 'user', label: 'Profile' },
  ],
  Admin: [
    { to: '/admin', icon: 'settings', label: 'Account Activation', end: true },
    { to: '/calendar', icon: 'calendar', label: 'Training Calendar' },
    { to: '/profile', icon: 'user', label: 'Profile' },
  ],
}

function navFor(role) {
  if (role === 'Admin') return NAV.Admin
  if (role === 'Employee') return NAV.Employee
  return NAV.Reviewer
}

export function Seal({ size = 40 }) {
  return <img src="/seal-56586a.png" width={size} height={size} alt="MSU at Naawan seal" className="seal" style={{ objectFit: 'contain' }} />
}

export default function Shell({ children }) {
  const { account, employee, data, my, signOut, markAllRead, markRead, searchAll, setSyncFailed, resetDemo, toast } = useApp()
  const [menuOpen, setMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [demoOpen, setDemoOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const searchRef = useRef(null)

  useEffect(() => { setMenuOpen(false); setNotifOpen(false); setDemoOpen(false); setSearchOpen(false) }, [location.pathname])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') { setSearchOpen(false); setNotifOpen(false); setDemoOpen(false) }
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); searchRef.current?.focus(); setSearchOpen(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const unread = my.notifs.filter((n) => !n.read).length
  const results = searchOpen && query.trim() ? searchAll(query) : null

  const reviewCount = (() => {
    if (!account || account.role === 'Employee' || account.role === 'Admin') return 0
    let n = data.applications.filter((a) => a.state === 'InReview' && STAGES[a.stage - 1].role === account.role).length
    if (account.role === 'OfficeHead') {
      n = data.applications.filter((a) => {
        if (a.state !== 'InReview' || a.stage !== 2) return false
        const emp = data.employees.find((e) => e.id === a.employeeId)
        return emp.unitId === account.scopeUnitId
      }).length
    }
    if (account.role === 'LDUnit') n += data.idps.filter((p) => p.state === 'Submitted').length + data.records.filter((r) => r.certificate?.state === 'Pending').length
    return n
  })()

  const goResult = (to) => { setSearchOpen(false); setQuery(''); navigate(to) }

  return (
    <div className="shell">
      {menuOpen && <div className="side-scrim" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <Link to="/" className="brand">
          <Seal />
          <span className="brand-text">
            <b>COELDMS</b>
            <small>MSU at Naawan · OHRM</small>
          </span>
        </Link>
        <p className="side-caption">Office of HRM</p>
        <nav className="side-nav" aria-label="Primary">
          {navFor(account.role).map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {item.to === '/review' && reviewCount > 0 && <em className="nav-badge">{reviewCount}</em>}
              {item.to === '/applications' && my.apps.some((a) => a.state === 'Returned') && <em className="nav-badge nav-badge-alert">!</em>}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <div className="version-pill"><span>COELDMS <b>Online</b></span><i>v2.4</i></div>
          <div className="side-user">
            <Avatar employee={employee} size={36} />
            <div>
              <b>{employee?.name}</b>
              <small>{ROLE_LABELS[account.role]}</small>
            </div>
          </div>
          <button className="side-logout" onClick={() => { signOut(); navigate('/signin') }}>
            <Icon name="logout" size={16} /> Sign out
          </button>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <button className="icon-btn topbar-menu" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Icon name="menu" size={22} /></button>
          <div className="global-search">
            <Icon name="search" size={17} />
            <input
              ref={searchRef}
              value={query}
              placeholder="Search activities, records, people..."
              onChange={(e) => { setQuery(e.target.value); setSearchOpen(true) }}
              onFocus={() => setSearchOpen(true)}
              aria-label="Global search"
            />
            {query && <button className="icon-btn icon-btn-xs" onClick={() => { setQuery(''); setSearchOpen(false) }} aria-label="Clear search"><Icon name="x" size={14} /></button>}
            <kbd className="search-kbd">⌘K</kbd>
            {results && (
              <div className="search-pop" role="listbox">
                {results.total === 0 && <p className="search-empty">No matches for “{query}” in your records.</p>}
                {[
                  ['Applications', results.apps, (a) => ({ key: a.id, title: `${a.ref || 'Draft'} · ${a.title}`, sub: a.state, to: `/applications/${a.id}` })],
                  ['Trainings', results.trainings, (a) => ({ key: a.id, title: a.title, sub: `${a.type} · ${a.provider}`, to: '/calendar' })],
                  ['Competencies', results.competencies, (c) => ({ key: c.id, title: c.name, sub: `${c.category} · IDP ${c.year}`, to: `/idp/${c.idpId}` })],
                  ['Records', results.records, (r) => ({ key: r.id, title: r.title, sub: `${r.hours} h · completed`, to: '/records' })],
                ].map(([label, items, map]) => items.length > 0 && (
                  <div key={label} className="search-group">
                    <p className="search-group-title">{label} <em>{items.length}</em></p>
                    {items.slice(0, 5).map((it) => {
                      const m = map(it)
                      return (
                        <button key={m.key} className="search-item" onClick={() => goResult(m.to)}>
                          <span>{m.title}</span><small>{m.sub}</small>
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="topbar-right">
            <span className={`sync-pill ${data.sync.failed ? 'sync-bad' : ''}`} title={`Last synced ${fmtDateTime(data.sync.lastSync)}`}>
              <i className="sync-dot" /> {data.sync.failed ? 'Sync error' : 'Synced'}
            </span>

            <div className="pop-wrap">
              <button className="icon-btn topbar-icon" onClick={() => { setDemoOpen(!demoOpen); setNotifOpen(false) }} aria-label="Demo controls" title="Demo scenario controls">
                <Icon name="flask" size={19} />
              </button>
              {demoOpen && (
                <div className="pop demo-pop">
                  <p className="pop-title">Demo scenario controls</p>
                  <p className="pop-note">For live demonstration of the SRS dashboard states (FR-008).</p>
                  <button className="pop-action" onClick={() => { setSyncFailed(!data.sync.failed); setDemoOpen(false); navigate('/') }}>
                    <Icon name={data.sync.failed ? 'refresh' : 'alert'} size={16} />
                    {data.sync.failed ? 'Restore data sync' : 'Simulate data-sync failure'}
                  </button>
                  <button className="pop-action" onClick={() => { resetDemo(); setDemoOpen(false) }}>
                    <Icon name="undo" size={16} /> Reset demo data to seed
                  </button>
                </div>
              )}
            </div>

            <div className="pop-wrap">
              <button className="icon-btn topbar-icon" onClick={() => { setNotifOpen(!notifOpen); setDemoOpen(false) }} aria-label={`Notifications, ${unread} unread`}>
                <Icon name="bell" size={19} />
                {unread > 0 && <em className="bell-badge">{unread}</em>}
              </button>
              {notifOpen && (
                <div className="pop notif-pop">
                  <div className="pop-head">
                    <p className="pop-title">Notifications</p>
                    {unread > 0 && <button className="link-btn" onClick={markAllRead}>Mark all read</button>}
                  </div>
                  <div className="notif-list">
                    {my.notifs.length === 0 && <p className="search-empty">No notifications yet.</p>}
                    {my.notifs.slice(0, 12).map((n) => (
                      <button key={n.id} className={`notif ${n.read ? '' : 'notif-unread'}`} onClick={() => markRead(n.id)}>
                        <Chip status={n.category === 'Approval' ? 'InReview' : n.category === 'IDP' ? 'Submitted' : n.category === 'LAP' ? 'Overdue' : 'Scheduled'} dot={false}>{n.category}</Chip>
                        <span className="notif-msg">{n.message}</span>
                        <small>{fmtDateTime(n.createdAt)}{n.emailSent ? ' · email sent' : ''}</small>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link to="/profile" className="topbar-user" aria-label="Profile and account settings">
              <Avatar employee={employee} size={34} />
            </Link>
          </div>
        </header>

        {(notifOpen || demoOpen || searchOpen) && <div className="pop-scrim" onClick={() => { setNotifOpen(false); setDemoOpen(false); setSearchOpen(false) }} />}

        <main className="page">{children}</main>
        <footer className="app-foot">
          <span>COELDMS · Office of Human Resource Management, Mindanao State University at Naawan</span>
          <span>Data Privacy Act (RA 10173) compliant · Academic prototype with synthetic data</span>
        </footer>
      </div>
    </div>
  )
}
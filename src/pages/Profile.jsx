import React, { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../store/store.jsx'
import { Icon, Chip, Avatar, Field, Modal, PageHead, ROLE_LABELS } from '../components/ui.jsx'
import { MAX_FILE_MB, passwordIssues } from '../lib/rules.js'

const PREF_META = [
  ['Approval', 'Approval updates', 'Endorsements, returns, and final decisions on your applications'],
  ['IDP', 'IDP notices', 'Submission confirmations and OHRM L&D Unit review results'],
  ['LAP', 'LAP reminders', 'Deadline reminders and compliance flags for Learning Action Plans'],
  ['Calendar', 'Calendar postings', 'New training sessions posted by OHRM and colleges/units'],
]

// ── Profile & settings (FR-005, FR-031 · Figure 5.14) ─────────────────────────
export default function Profile() {
  const { account, employee, data, updateProfile, changePassword, setPrefs, signOut, toast } = useApp()
  const navigate = useNavigate()
  const unit = data.units.find((u) => u.id === employee?.unitId)
  const photoRef = useRef(null)
  const [mobile, setMobile] = useState(employee?.mobile || '')
  const [pwOpen, setPwOpen] = useState(false)
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [pwErr, setPwErr] = useState('')

  const onPhoto = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!['image/jpeg', 'image/png'].includes(f.type)) { toast('error', 'Profile photo must be a JPG or PNG image.'); return }
    if (f.size > MAX_FILE_MB * 1024 * 1024) { toast('error', `Photo exceeds the ${MAX_FILE_MB} MB size limit.`); return }
    const reader = new FileReader()
    reader.onload = () => { updateProfile({ photo: reader.result }); toast('success', 'Profile photo updated.') }
    reader.readAsDataURL(f)
  }

  const saveContact = () => {
    if (mobile && !/^[\d\s+()-]{7,16}$/.test(mobile.trim())) { toast('error', 'Enter a valid mobile number (digits, spaces, +, -, parentheses).'); return }
    updateProfile({ mobile: mobile.trim() })
    toast('success', 'Contact details saved.')
  }

  const doChangePw = () => {
    setPwErr('')
    if (pw.next !== pw.confirm) { setPwErr('New passwords do not match.'); return }
    const res = changePassword(pw.current, pw.next)
    if (res.error) { setPwErr(res.error); return }
    toast('success', 'Password changed. Use it on your next sign-in.')
    setPwOpen(false); setPw({ current: '', next: '', confirm: '' })
  }

  const togglePref = (key) => {
    setPrefs({ ...account.prefs, [key]: !account.prefs?.[key] })
    toast('success', `${PREF_META.find(([k]) => k === key)[1]} ${account.prefs?.[key] ? 'muted' : 'enabled'} (in-app + email).`)
  }

  const issues = passwordIssues(pw.next)

  return (
    <div>
      <PageHead crumbs={[{ label: 'Profile & Settings' }]} title="Profile & Settings"
        sub="Employment details are maintained by OHRM and are read-only. You can update your photo, contact number, password, and notification preferences." />

      <div className="grid" style={{ gridTemplateColumns: '340px 1fr', alignItems: 'start' }}>
        <section className="card enter" style={{ textAlign: 'center' }}>
          <div className="photo-edit">
            <Avatar employee={employee} size={110} />
            <button className="icon-btn" onClick={() => photoRef.current?.click()} aria-label="Change profile photo"><Icon name="edit" size={14} /></button>
            <input ref={photoRef} type="file" accept=".jpg,.jpeg,.png" hidden onChange={onPhoto} />
          </div>
          <h2 style={{ marginTop: 14 }}>{employee?.name}</h2>
          <p className="small muted">{employee?.position}</p>
          <div className="row mt" style={{ justifyContent: 'center' }}>
            <Chip status={account.role}>{ROLE_LABELS[account.role]}</Chip>
            <Chip status="Approved">Active</Chip>
          </div>
          <dl className="kv mt" style={{ textAlign: 'left', gridTemplateColumns: '110px 1fr' }}>
            <dt>Employee ID</dt><dd>{employee?.code}</dd>
            <dt>MSU email</dt><dd style={{ wordBreak: 'break-all' }}>{account.email}</dd>
            <dt>Office</dt><dd>{unit?.name}</dd>
            <dt>Employment</dt><dd>{employee?.employmentType}</dd>
          </dl>
          {employee?.photo && (
            <button className="btn btn-ghost btn-sm mt" onClick={() => { updateProfile({ photo: null }); toast('success', 'Photo removed.') }}>
              <Icon name="trash" size={14} /> Remove photo
            </button>
          )}
          <button className="btn btn-ghost btn-block mt" onClick={() => { signOut(); navigate('/signin') }}>
            <Icon name="logout" size={16} /> Sign out
          </button>
        </section>

        <div className="stack">
          <section className="card enter enter-1">
            <div className="card-title"><h2><Icon name="phone" size={17} /> Contact details</h2></div>
            <div className="form-grid">
              <Field label="Mobile number" hint="Used by OHRM for urgent L&D coordination">
                <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="0917 000 0000" />
              </Field>
              <Field label="Official MSU email" hint="Contact OHRM to change your institutional email">
                <input value={account.email} disabled />
              </Field>
            </div>
            <div className="row mt">
              <button className="btn btn-primary btn-sm" onClick={saveContact}><Icon name="check" size={15} /> Save contact</button>
            </div>
          </section>

          <section className="card enter enter-2">
            <div className="card-title">
              <h2><Icon name="lock" size={17} /> Security</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => { setPwOpen(true); setPwErr('') }}><Icon name="edit" size={14} /> Change password</button>
            </div>
            <p className="small muted">Passwords need at least 8 characters with one number and one symbol (FR-032). Your session {`is stored ${localStorage.getItem('coeldms:session') ? 'on this device (Remember me)' : 'for this browser session only'}.`}</p>
          </section>

          <section className="card enter enter-3">
            <div className="card-title"><h2><Icon name="bell" size={17} /> Notification preferences</h2></div>
            <p className="small muted mb">In-app notifications are always delivered; these switches also control the email copy sent to your MSU inbox.</p>
            {PREF_META.map(([key, label, desc]) => (
              <div className="pref-row" key={key}>
                <div><b>{label}</b><small>{desc}</small></div>
                <label className="switch">
                  <input type="checkbox" checked={!!account.prefs?.[key]} onChange={() => togglePref(key)} aria-label={label} />
                  <i />
                </label>
              </div>
            ))}
          </section>
        </div>
      </div>

      <Modal open={pwOpen} onClose={() => setPwOpen(false)} title="Change password"
        footer={<>
          <button className="btn btn-ghost" onClick={() => setPwOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={doChangePw} disabled={!pw.current || !pw.next || !pw.confirm}>Update password</button>
        </>}>
        {pwErr && <p className="field-msg mb" role="alert">{pwErr}</p>}
        <div className="stack" style={{ gap: 14 }}>
          <Field label="Current password" required>
            <input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" />
          </Field>
          <Field label="New password" required hint="At least 8 characters, one number, one symbol">
            <input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" />
          </Field>
          <div className="pw-meter" aria-hidden="true">
            {[0, 1, 2].map((i) => <i key={i} className={pw.next && issues.length <= 2 - i ? 'ok' : ''} />)}
          </div>
          <Field label="Confirm new password" required error={pw.confirm && pw.next !== pw.confirm ? 'Passwords do not match.' : undefined}>
            <input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} autoComplete="new-password" />
          </Field>
        </div>
      </Modal>
    </div>
  )
}
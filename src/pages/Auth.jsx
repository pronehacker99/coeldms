import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../store/store.jsx'
import { Icon, Field, Modal, Banner } from '../components/ui.jsx'
import { Seal } from '../components/Shell.jsx'
import { isStrongPassword, passwordIssues, EMPLOYMENT_TYPES } from '../lib/rules.js'
import { DEMO_PASSWORD } from '../data/seed.js'
import { homeFor } from '../App.jsx'

const DEMO_ACCOUNTS = [
  ['maria.santos@msunaawan.edu.ph', 'Employee — approved IDP, active applications, LAP overdue'],
  ['juan.delacruz@msunaawan.edu.ph', 'Employee — no IDP on file (applications locked)'],
  ['ana.reyes@msunaawan.edu.ph', 'Employee — returned IDP (revise & resubmit)'],
  ['lorna.bautista@msunaawan.edu.ph', 'Employee — IDP submitted, awaiting review'],
  ['ricardo.lim@msunaawan.edu.ph', 'Office Head — Stage 2 endorsement'],
  ['grace.fernandez@msunaawan.edu.ph', 'OHRM L&D Unit — IDP review, Stage 3, certificates'],
  ['elena.cruz@msunaawan.edu.ph', 'OVCAA / OVCFA — Stage 4 review'],
  ['alicia.ramos@msunaawan.edu.ph', 'Chancellor — Stage 5 final approval'],
  ['admin.ohrm@msunaawan.edu.ph', 'Administrator — account activation & roles'],
  ['pedro.penduko@msunaawan.edu.ph', 'Pending registration — sign-in denied until activated'],
]

function AuthAside() {
  return (
    <aside className="auth-aside">
      <div className="auth-brand">
        <Seal size={52} />
        <div><b>MSU at Naawan</b><small>Office of Human Resource Management</small></div>
      </div>
      <div className="auth-pitch">
        <h1>Competency-Based Employee <em>Learning and Development</em></h1>
        <p>Plan, approve, and track employee development in one place.</p>
        <div className="auth-features">
          <div className="auth-feature">
            <span className="af-icon"><Icon name="plan" size={19} /></span>
            <div><b>IDP management</b><small>Build your annual Individual Development Plan from IPCR competency gaps — up to 5 competencies, 40 hours.</small></div>
          </div>
          <div className="auth-feature">
            <span className="af-icon"><Icon name="shield" size={19} /></span>
            <div><b>Approval tracking</b><small>Follow your L&D application through the five-stage route: Office Head, OHRM L&D Unit, OVCAA/OVCFA, and Chancellor.</small></div>
          </div>
          <div className="auth-feature">
            <span className="af-icon"><Icon name="award" size={19} /></span>
            <div><b>L&D records and certificates</b><small>Receive your Authority to Attend, upload certificates for verification, and submit your Learning Action Plan on time.</small></div>
          </div>
        </div>
      </div>
      <p className="auth-foot">Mindanao State University at Naawan · Office of Human Resource Management</p>
      <p className="auth-foot">Need help? Contact the OHRM · local 204 · Academic prototype with synthetic data (SRS NFR-013)</p>
    </aside>
  )
}

export function SignIn() {
  const { signIn, toast } = useApp()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [forgot, setForgot] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = (e) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) { setError('Enter your MSU email and password.'); return }
    setBusy(true)
    setTimeout(() => {
      const res = signIn(email, password, remember)
      setBusy(false)
      if (res.error) { setError(res.error); return }
      toast('success', 'Signed in. Welcome back!')
      navigate(homeFor(res.account.role))
    }, 450)
  }

  return (
    <div className="auth-wrap">
      <AuthAside />
      <main className="auth-main">
        <p className="auth-top">No account? <Link to="/signup">Sign up</Link></p>
        <div className="auth-card enter">
          <h2>Sign in</h2>
          <p>Use your MSU at Naawan account to access COELDMS.</p>
          {error && <Banner tone="danger" icon="alert" title="Sign-in failed">{error}</Banner>}
          <form onSubmit={submit} className="stack" noValidate>
            <Field label="Email address" required>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="firstname.lastname@msunaawan.edu.ph" autoComplete="username" />
            </Field>
            <Field label="Password" required>
              <div style={{ position: 'relative' }}>
                <input type={showPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" style={{ paddingRight: 44 }} />
                <button type="button" className="icon-btn" style={{ position: 'absolute', right: 4, top: 3 }} onClick={() => setShowPw(!showPw)} aria-label={showPw ? 'Hide password' : 'Show password'}>
                  <Icon name="eye" size={17} />
                </button>
              </div>
            </Field>
            <div className="row spread">
              <label className="check-row"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me</label>
              <button type="button" className="link-btn" onClick={() => setForgot(true)}>Forgot password?</button>
            </div>
            <button className="btn btn-primary btn-block" disabled={busy}>
              {busy ? <span className="spinner" style={{ width: 17, height: 17, borderWidth: 2.5 }} /> : <Icon name="logout" size={17} />}
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          <p className="auth-note">Access is granted by role. Contact the OHRM L&D Unit for account issues.</p>

          <details className="demo-creds">
            <summary>Demo accounts for the live defense (password: {DEMO_PASSWORD})</summary>
            <table>
              <tbody>
                {DEMO_ACCOUNTS.map(([em, desc]) => (
                  <tr key={em}>
                    <td><button type="button" onClick={() => { setEmail(em); setPassword(DEMO_PASSWORD); setError('') }}>{em}</button></td>
                    <td className="muted">{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </div>
      </main>

      <Modal open={forgot} onClose={() => setForgot(false)} title="Reset your password"
        footer={<button className="btn btn-primary" onClick={() => setForgot(false)}>Got it</button>}>
        <p className="confirm-body">
          For security, password resets are handled by the OHRM systems administrator. Send your Employee ID
          and MSU email to <b>admin.ohrm@msunaawan.edu.ph</b> or visit the OHRM L&D Unit. A temporary
          password will be issued within one working day, and you will be asked to change it at first sign-in.
        </p>
      </Modal>
    </div>
  )
}

const EMPTY_FORM = {
  firstName: '', lastName: '', employeeCode: '', employmentType: '', email: '',
  unitId: '', position: '', mobile: '', password: '', confirm: '', consent: false,
}

export function SignUp() {
  const { signUp, data, toast } = useApp()
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [done, setDone] = useState(false)
  const [privacy, setPrivacy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const submit = (e) => {
    e.preventDefault()
    const res = signUp(form)
    if (res.errors) {
      setErrors(res.errors)
      toast('error', 'Please correct the highlighted fields.')
      const first = document.querySelector('.field-error input, .field-error select')
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setErrors({})
    setDone(true)
  }

  const pwChecks = [
    ['8+ characters', (form.password || '').length >= 8],
    ['one number', /\d/.test(form.password || '')],
    ['one symbol', /[^A-Za-z0-9]/.test(form.password || '')],
  ]

  if (done) {
    return (
      <div className="auth-wrap">
        <AuthAside />
        <main className="auth-main">
          <div className="auth-card enter" style={{ textAlign: 'center' }}>
            <span className="empty-icon" style={{ margin: '0 auto 14px', background: 'var(--success-bg)', color: 'var(--success)', borderColor: '#bcd9c5' }}>
              <Icon name="checkCircle" size={30} />
            </span>
            <h2>Registration received</h2>
            <p style={{ margin: '10px 0 20px' }}>
              Your account request for <b>{form.email}</b> is now pending OHRM verification.
              The administrator activates verified registrations within <b>3 working days</b>;
              you will receive an email once your account is active. New accounts start with the Employee role.
            </p>
            <Link className="btn btn-primary btn-block" to="/signin">Back to sign in</Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="auth-wrap">
      <AuthAside />
      <main className="auth-main">
        <p className="auth-top">Already registered? <Link to="/signin">Sign in</Link></p>
        <div className="auth-card auth-card-wide enter">
          <h2>Create your employee account</h2>
          <p>Sign up with your official MSU at Naawan details. Accounts are activated by the OHRM L&D Unit.</p>
          <form onSubmit={submit} className="stack" noValidate>
            <div className="form-grid">
              <Field label="First name" required error={errors.firstName}>
                <input value={form.firstName} onChange={set('firstName')} placeholder="Maria" />
              </Field>
              <Field label="Last name" required error={errors.lastName}>
                <input value={form.lastName} onChange={set('lastName')} placeholder="Santos" />
              </Field>
              <Field label="Employee ID" required error={errors.employeeCode} hint="As issued by OHRM, e.g., EMP-2024-0042">
                <input value={form.employeeCode} onChange={set('employeeCode')} placeholder="EMP-2026-0001" />
              </Field>
              <Field label="Employment type" required error={errors.employmentType}>
                <select value={form.employmentType} onChange={set('employmentType')}>
                  <option value="">Select…</option>
                  {EMPLOYMENT_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="MSU email" required error={errors.email} className="span-2" hint="Official @msunaawan.edu.ph address only">
                <input type="email" value={form.email} onChange={set('email')} placeholder="firstname.lastname@msunaawan.edu.ph" />
              </Field>
              <Field label="Office / department" required error={errors.unitId}>
                <select value={form.unitId} onChange={set('unitId')}>
                  <option value="">Select…</option>
                  {data.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </Field>
              <Field label="Position" required error={errors.position}>
                <input value={form.position} onChange={set('position')} placeholder="Administrative Assistant II" />
              </Field>
              <Field label="Password" required error={errors.password}>
                <input type="password" value={form.password} onChange={set('password')} autoComplete="new-password" />
                <span className="pw-meter">{pwChecks.map(([label, ok], i) => <i key={i} className={ok ? 'ok' : ''} title={label} />)}</span>
                <span className="field-hint">{pwChecks.map(([l, ok]) => `${ok ? '✓' : '○'} ${l}`).join('  ·  ')}</span>
              </Field>
              <Field label="Confirm password" required error={errors.confirm}>
                <input type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
              </Field>
            </div>

            <div className={`field ${errors.consent ? 'field-error' : ''}`}>
              <label className="check-row">
                <input type="checkbox" checked={form.consent} onChange={set('consent')} />
                <span>
                  I have read the <button type="button" className="link-btn" onClick={() => setPrivacy(true)}>Data Privacy Notice</button> and
                  consent to the collection and processing of my L&D information by OHRM for learning and development purposes.
                </span>
              </label>
              {errors.consent && <span className="field-msg" role="alert">{errors.consent}</span>}
            </div>

            <Banner tone="info" icon="info" title="Account type notice">
              New registrations default to the Employee role. Approver permissions are assigned only by the OHRM administrator after verification.
            </Banner>

            <button className="btn btn-primary btn-block"><Icon name="send" size={16} /> Submit registration</button>
          </form>
        </div>
      </main>

      <Modal open={privacy} onClose={() => setPrivacy(false)} title="Data Privacy Notice — COELDMS" wide
        footer={<button className="btn btn-primary" onClick={() => setPrivacy(false)}>Close</button>}>
        <div className="stack small" style={{ gap: 10 }}>
          <p><b>Purpose.</b> The Office of Human Resource Management (OHRM) of Mindanao State University at Naawan collects your employee information solely to administer Learning and Development (L&D) functions: Individual Development Plans, L&D applications and approvals, permits, training records, certificates, and Learning Action Plans.</p>
          <p><b>Data scope.</b> Only the minimum approved L&D data dictionary is stored: name, employee ID, MSU email, office/department, position, employment type, optional contact number and photo, and your L&D transaction records. No payroll, performance-rating, or medical data is collected (SRS NFR-012).</p>
          <p><b>Legal basis.</b> Processing is performed under Republic Act No. 10173 (Data Privacy Act of 2012) and its implementing rules, for the legitimate purpose of employee development administration.</p>
          <p><b>Access & retention.</b> Access is restricted by role: you see only your own records; approvers see only applications routed to their stage. Retention and disposal follow institution-approved rules. Audit entries are protected from modification.</p>
          <p><b>Contact.</b> For concerns, corrections, or requests about your data, contact the OHRM Data Protection focal person at admin.ohrm@msunaawan.edu.ph.</p>
          <p className="muted"><i>This prototype uses synthetic data only (SRS NFR-013). The final notice text is institution-supplied.</i></p>
        </div>
      </Modal>
    </div>
  )
}
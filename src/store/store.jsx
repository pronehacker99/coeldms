import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { buildSeed } from '../data/seed.js'
import {
  STAGES, signUpErrors, idpErrors, applicationErrors, fileIssue, lapCompliance,
  lapDueDate, nextRef, authenticityCode, today, isStrongPassword, passwordIssues,
} from '../lib/rules.js'

const DATA_KEY = 'coeldms:data'
const SESSION_KEY = 'coeldms:session'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

const clone = (x) => JSON.parse(JSON.stringify(x))
const nowISO = () => new Date().toISOString()

function loadInitial() {
  try {
    const raw = localStorage.getItem(DATA_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed.version === 3) return parsed
    }
  } catch { /* corrupted storage falls back to a fresh seed */ }
  return buildSeed()
}

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || 'null')
  } catch { return null }
}

export function AppProvider({ children }) {
  const [data, setData] = useState(loadInitial)
  const [session, setSession] = useState(loadSession)
  const [toasts, setToasts] = useState([])
  const [syncing, setSyncing] = useState(false)
  const toastSeq = useRef(0)

  useEffect(() => {
    try { localStorage.setItem(DATA_KEY, JSON.stringify(data)) } catch { /* storage full — keep in-memory */ }
  }, [data])

  // Completed approved activities become training records (SRS: one record per completed application).
  useEffect(() => {
    setData((prev) => {
      const s = clone(prev)
      let changed = false
      for (const app of s.applications) {
        if (app.state === 'Approved' && app.end < today() && !s.records.some((r) => r.applicationId === app.id)) {
          s.counters.record += 1
          s.records.push({
            id: 'r' + s.counters.record, applicationId: app.id, employeeId: app.employeeId, activityId: app.activityId,
            title: app.title, type: app.type, provider: app.provider, completionDate: app.end, hours: app.hours,
            certificate: null, lap: null,
          })
          changed = true
        }
      }
      return changed ? s : prev
    })
  }, [])

  const toast = (kind, msg) => {
    const id = ++toastSeq.current
    setToasts((t) => [...t, { id, kind, msg }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4600)
  }

  const account = useMemo(() => data.accounts.find((a) => a.id === session?.accountId) || null, [data.accounts, session])
  const employee = useMemo(() => (account ? data.employees.find((e) => e.id === account.employeeId) : null), [account, data.employees])

  const mutate = (fn) => setData((prev) => { const s = clone(prev); fn(s); return s })

  const pushNotif = (s, accountId, category, message, ref = null) => {
    const acc = s.accounts.find((a) => a.id === accountId)
    if (!acc) return
    s.counters.notif += 1
    s.notifications.unshift({
      id: 'n' + s.counters.notif, accountId, category, message, ref,
      createdAt: nowISO(), read: false, emailSent: !!acc.prefs?.[category],
    })
  }

  const actorName = () => employee?.name || 'System'

  // ── Auth (FR-001 … FR-004, FR-032) ─────────────────────────────────────────
  const signIn = (email, password, remember) => {
    const acc = data.accounts.find((a) => a.email.toLowerCase() === String(email).trim().toLowerCase())
    if (!acc || acc.password !== password) return { error: 'Incorrect MSU email or password. Please try again.' }
    if (!acc.active) return { error: 'This registration is still pending OHRM activation. You will receive an email once your account is verified (within 3 working days).' }
    const sess = { accountId: acc.id, at: nowISO() }
    setSession(sess)
    try {
      localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY)
      ;(remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(sess))
    } catch { /* private mode */ }
    return { ok: true, account: acc }
  }

  const signUp = (form) => {
    const errors = signUpErrors(form, data.accounts, data.employees)
    if (Object.keys(errors).length) return { errors }
    mutate((s) => {
      s.counters.employee += 1; s.counters.account += 1
      const eid = 'e' + s.counters.employee
      const aid = 'a' + s.counters.account
      s.employees.push({
        id: eid, code: form.employeeCode.trim(), name: `${form.firstName.trim()} ${form.lastName.trim()}`,
        email: form.email.trim().toLowerCase(), position: form.position.trim(), employmentType: form.employmentType,
        unitId: form.unitId, mobile: form.mobile?.trim() || '', photo: null,
      })
      s.accounts.push({
        id: aid, employeeId: eid, email: form.email.trim().toLowerCase(), password: form.password,
        role: 'Employee', scopeUnitId: null, active: false,
        prefs: { Approval: true, IDP: true, LAP: true, Calendar: false },
      })
      for (const admin of s.accounts.filter((a) => a.role === 'Admin'))
        pushNotif(s, admin.id, 'Approval', `New registration: ${form.firstName} ${form.lastName} (${form.employeeCode}) is awaiting activation.`, aid)
    })
    return { ok: true }
  }

  const signOut = () => {
    setSession(null)
    try { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY) } catch { /* noop */ }
  }

  // ── Profile (FR-005) ────────────────────────────────────────────────────────
  const updateProfile = ({ mobile, photo }) => mutate((s) => {
    const e = s.employees.find((x) => x.id === account.employeeId)
    if (mobile !== undefined) e.mobile = mobile
    if (photo !== undefined) e.photo = photo
  })

  const changePassword = (current, next) => {
    if (account.password !== current) return { error: 'Your current password is incorrect.' }
    const issues = passwordIssues(next)
    if (issues.length) return { error: 'New password needs ' + issues.join(', ') + '.' }
    mutate((s) => { s.accounts.find((a) => a.id === account.id).password = next })
    return { ok: true }
  }

  const setPrefs = (prefs) => mutate((s) => { s.accounts.find((a) => a.id === account.id).prefs = { ...prefs } })

  // ── IDP (FR-009 … FR-014) ───────────────────────────────────────────────────
  const saveIdp = ({ id, year, justification, competencies }) => {
    let outId = id
    mutate((s) => {
      if (id) {
        const p = s.idps.find((x) => x.id === id)
        if (!p || !['Draft', 'Returned'].includes(p.state)) return
        p.justification = justification; p.competencies = competencies
      } else {
        s.counters.idp += 1
        outId = 'idp' + s.counters.idp
        s.idps.push({
          id: outId, employeeId: account.employeeId, year, state: 'Draft', justification,
          submittedAt: null, reviewedBy: null, remarks: null, competencies,
          trail: [{ at: nowISO(), actor: actorName(), action: 'Draft created' }],
        })
      }
    })
    return outId
  }

  const submitIdp = (id, { justification, competencies } = {}) => {
    const plan = data.idps.find((x) => x.id === id)
    const candidate = { ...plan, justification: justification ?? plan.justification, competencies: competencies ?? plan.competencies }
    const errs = idpErrors(candidate, { forSubmit: true })
    const invalid = errs.plan || errs.hours || errs.justification || errs.rows.some((r) => Object.keys(r).length)
    if (invalid) return { errors: errs }
    mutate((s) => {
      const p = s.idps.find((x) => x.id === id)
      p.justification = candidate.justification; p.competencies = candidate.competencies
      const resubmit = p.state === 'Returned'
      p.state = 'Submitted'; p.submittedAt = nowISO(); p.remarks = null
      p.trail.push({ at: nowISO(), actor: actorName(), action: resubmit ? 'Revised and resubmitted' : 'Submitted for review' })
      pushNotif(s, account.id, 'IDP', `Your ${p.year} IDP was ${resubmit ? 'resubmitted' : 'submitted'} to the OHRM L&D Unit for review.`, p.id)
      for (const rev of s.accounts.filter((a) => a.role === 'LDUnit'))
        pushNotif(s, rev.id, 'IDP', `${actorName()} submitted a ${p.year} IDP for review.`, p.id)
    })
    return { ok: true }
  }

  const reviewIdp = (id, decision, remarks) => {
    if (account.role !== 'LDUnit') return { error: 'Only the OHRM L&D Unit can review IDPs.' }
    if (decision === 'Returned' && !remarks?.trim()) return { error: 'Remarks are required when returning an IDP.' }
    mutate((s) => {
      const p = s.idps.find((x) => x.id === id)
      if (p.state !== 'Submitted') return
      p.state = decision; p.reviewedBy = account.id; p.remarks = remarks?.trim() || null
      p.trail.push({ at: nowISO(), actor: `${actorName()} (OHRM L&D Unit)`, action: decision === 'Approved' ? 'Approved' : 'Returned', remarks: remarks?.trim() || undefined })
      const empAcc = s.accounts.find((a) => a.employeeId === p.employeeId)
      if (empAcc) pushNotif(s, empAcc.id, 'IDP',
        decision === 'Approved'
          ? `Your ${p.year} IDP was approved. L&D applications are now unlocked for ${p.year}.`
          : `Your ${p.year} IDP was returned with remarks. Revise and resubmit to unlock L&D applications.`, p.id)
    })
    return { ok: true }
  }

  // ── Applications (FR-015 … FR-023) ──────────────────────────────────────────
  const saveAppDraft = (fields, id) => {
    let outId = id
    mutate((s) => {
      if (id) {
        const a = s.applications.find((x) => x.id === id)
        if (a && a.state === 'Draft') Object.assign(a, fields)
      } else {
        s.counters.app2026 += 1
        outId = 'app' + s.counters.app2026
        s.applications.push({
          id: outId, ref: null, employeeId: account.employeeId, ...fields,
          stage: 1, state: 'Draft', submittedAt: null, response: null,
          stages: STAGES.map((st) => ({ seq: st.seq, role: st.role, label: st.label, decision: null, by: null, at: null, remarks: null })),
        })
      }
    })
    return outId
  }

  const submitApplication = (fields, draftId) => {
    const idp = data.idps.find((x) => x.id === fields.idpId)
    const candidate = { id: draftId, ...fields }
    const errs = applicationErrors(candidate, { idp, applications: data.applications })
    if (Object.keys(errs).length) return { errors: errs }
    let out = {}
    mutate((s) => {
      const year = idp.year
      const key = year === 2025 ? 'app2025' : 'app2026'
      s.counters[key] += 1
      const ref = nextRef('LD', year, s.counters[key])
      let app
      if (draftId) {
        app = s.applications.find((x) => x.id === draftId)
        Object.assign(app, fields)
      } else {
        s.counters.app2026 += 1
        app = {
          id: 'app' + s.counters.app2026, employeeId: account.employeeId, ...fields,
          stages: STAGES.map((st) => ({ seq: st.seq, role: st.role, label: st.label, decision: null, by: null, at: null, remarks: null })),
          response: null,
        }
        s.applications.push(app)
      }
      app.ref = ref; app.state = 'InReview'; app.stage = 2; app.submittedAt = nowISO()
      app.stages[0] = { ...app.stages[0], decision: 'Endorsed', by: actorName(), at: nowISO() }
      pushNotif(s, account.id, 'Approval', `${ref} was submitted. It is now with the Office Head (Stage 2 of 5).`, ref)
      const emp = s.employees.find((e) => e.id === account.employeeId)
      for (const oh of s.accounts.filter((a) => a.role === 'OfficeHead' && a.scopeUnitId === emp.unitId))
        pushNotif(s, oh.id, 'Approval', `${actorName()} submitted ${ref} for your Stage 2 endorsement.`, ref)
      out = { id: app.id, ref }
    })
    return { ok: true, ...out }
  }

  const canDecide = (app) => {
    if (!account || app.state !== 'InReview') return false
    const stage = STAGES[app.stage - 1]
    if (account.role !== stage.role) return false
    if (account.role === 'OfficeHead') {
      const emp = data.employees.find((e) => e.id === app.employeeId)
      return account.scopeUnitId === emp.unitId
    }
    return true
  }

  const decideApplication = (appId, decision, remarks) => {
    const app = data.applications.find((a) => a.id === appId)
    if (!canDecide(app)) return { error: 'Only the assigned approver of the current stage may decide this application.' }
    if (decision === 'Returned' && !remarks?.trim()) return { error: 'Remarks are required when returning an application.' }
    mutate((s) => {
      const a = s.applications.find((x) => x.id === appId)
      const st = a.stages[a.stage - 1]
      st.decision = decision; st.by = actorName(); st.at = nowISO(); st.remarks = remarks?.trim() || null
      const empAcc = s.accounts.find((x) => x.employeeId === a.employeeId)
      if (decision === 'Returned') {
        a.state = 'Returned'
        if (empAcc) pushNotif(s, empAcc.id, 'Approval', `${a.ref} was returned at Stage ${a.stage} (${st.label}) with remarks. Revise and resubmit to continue.`, a.ref)
        return
      }
      if (a.stage < 5) {
        a.stage += 1
        const next = STAGES[a.stage - 1]
        if (empAcc) pushNotif(s, empAcc.id, 'Approval', `${a.ref} was endorsed at Stage ${st.seq}. Now with ${next.label} (Stage ${a.stage} of 5).`, a.ref)
        const emp = s.employees.find((e) => e.id === a.employeeId)
        for (const nx of s.accounts.filter((x) => x.role === next.role && (next.role !== 'OfficeHead' || x.scopeUnitId === emp.unitId)))
          pushNotif(s, nx.id, 'Approval', `${a.ref} is awaiting your Stage ${a.stage} decision.`, a.ref)
      } else {
        a.state = 'Approved'
        const year = new Date(a.start + 'T00:00:00').getFullYear()
        s.counters.permit2026 += 1
        const no = nextRef('ATA', year, s.counters.permit2026)
        s.permits.push({
          id: 'p' + s.counters.permit2026, applicationId: a.id, no,
          code: authenticityCode(Date.now() % 2147483647), issuedAt: nowISO(), dueDate: lapDueDate(a.end),
        })
        if (empAcc) pushNotif(s, empAcc.id, 'Approval', `${a.ref} was approved by the Chancellor. Your Official L&D Authority to Attend (${no}) has been issued.`, a.ref)
        if (a.end < today()) {
          s.counters.record += 1
          s.records.push({
            id: 'r' + s.counters.record, applicationId: a.id, employeeId: a.employeeId, activityId: a.activityId,
            title: a.title, type: a.type, provider: a.provider, completionDate: a.end, hours: a.hours, certificate: null, lap: null,
          })
        }
      }
    })
    return { ok: true }
  }

  const reviseApplication = (appId, changes, response) => {
    const app = data.applications.find((a) => a.id === appId)
    if (!app || app.state !== 'Returned') return { error: 'Only returned applications can be revised.' }
    if (!response?.trim()) return { error: 'A response to the approver’s remarks is required.' }
    const idp = data.idps.find((x) => x.id === app.idpId)
    const candidate = { ...app, ...changes }
    const errs = applicationErrors(candidate, { idp, applications: data.applications })
    if (Object.keys(errs).length) return { errors: errs }
    mutate((s) => {
      const a = s.applications.find((x) => x.id === appId)
      const returningStage = a.stage
      Object.assign(a, changes)
      a.response = response.trim()
      a.revisions = [...(a.revisions || []), { at: nowISO(), by: actorName(), response: response.trim(), stage: returningStage }]
      const st = a.stages[returningStage - 1]
      st.decision = null; st.by = null; st.at = null // original remarks preserved in a.revisions log
      a.state = 'InReview'
      const empAcc = s.accounts.find((x) => x.employeeId === a.employeeId)
      if (empAcc) pushNotif(s, empAcc.id, 'Approval', `${a.ref} was revised and resubmitted to ${st.label} (Stage ${returningStage}).`, a.ref)
      const emp = s.employees.find((e) => e.id === a.employeeId)
      for (const rv of s.accounts.filter((x) => x.role === st.role && (st.role !== 'OfficeHead' || x.scopeUnitId === emp.unitId)))
        pushNotif(s, rv.id, 'Approval', `${a.ref} was resubmitted with a response to your remarks.`, a.ref)
    })
    return { ok: true }
  }

  const withdrawApplication = (appId) => {
    mutate((s) => {
      const a = s.applications.find((x) => x.id === appId)
      if (!a || !['InReview', 'Returned'].includes(a.state)) return
      a.state = 'Withdrawn'
      a.withdrawnAt = nowISO()
      pushNotif(s, account.id, 'Approval', `${a.ref} was withdrawn. ${a.hours} h were released back to your IDP allocation.`, a.ref)
    })
    return { ok: true }
  }

  // ── Records, certificates, LAP (FR-026 … FR-030) ────────────────────────────
  const uploadCertificate = (recordId, fileMeta) => {
    const issue = fileIssue(fileMeta)
    if (issue) return { error: issue }
    mutate((s) => {
      const r = s.records.find((x) => x.id === recordId && x.employeeId === account.employeeId)
      if (!r) return
      r.certificate = { name: fileMeta.name, size: fileMeta.size, type: fileMeta.type, uploadedAt: nowISO(), state: 'Pending', verifiedBy: null, verifiedAt: null }
      for (const rev of s.accounts.filter((a) => a.role === 'LDUnit'))
        pushNotif(s, rev.id, 'Approval', `${actorName()} uploaded a certificate for “${r.title}” — awaiting verification.`, r.id)
    })
    return { ok: true }
  }

  const verifyCertificate = (recordId) => {
    if (account.role !== 'LDUnit') return { error: 'Only the OHRM L&D Unit can verify certificates.' }
    mutate((s) => {
      const r = s.records.find((x) => x.id === recordId)
      if (!r?.certificate || r.certificate.state === 'Verified') return
      r.certificate.state = 'Verified'; r.certificate.verifiedBy = actorName(); r.certificate.verifiedAt = nowISO()
      const empAcc = s.accounts.find((a) => a.employeeId === r.employeeId)
      if (empAcc) pushNotif(s, empAcc.id, 'Approval', `Your certificate for “${r.title}” was verified. ${r.hours} h now count toward your verified L&D hours.`, r.id)
    })
    return { ok: true }
  }

  const submitLAP = (recordId, text) => {
    if (!text?.trim()) return { error: 'Describe your learning action plan before submitting.' }
    const rec = data.records.find((r) => r.id === recordId)
    if (rec?.lap) return { error: 'A Learning Action Plan was already submitted for this record.' }
    mutate((s) => {
      const r = s.records.find((x) => x.id === recordId && x.employeeId === account.employeeId)
      if (!r || r.lap) return
      const state = lapCompliance(r.completionDate, nowISO())
      r.lap = { text: text.trim(), submittedAt: nowISO(), dueDate: lapDueDate(r.completionDate), state }
      pushNotif(s, account.id, 'LAP', `Your LAP for “${r.title}” was recorded as ${state === 'OnTime' ? 'on time' : 'overdue (late submission)'}.`, r.id)
      for (const rev of s.accounts.filter((a) => a.role === 'LDUnit'))
        pushNotif(s, rev.id, 'LAP', `${actorName()} submitted a LAP for “${r.title}” (${state === 'OnTime' ? 'on time' : 'late'}).`, r.id)
    })
    return { ok: true }
  }

  // ── Calendar maintenance (FR-024, L&D Unit) ─────────────────────────────────
  const addActivity = (fields) => {
    if (account.role !== 'LDUnit' && account.role !== 'Admin') return { error: 'Only the OHRM L&D Unit maintains the calendar.' }
    if (!fields.title?.trim() || !fields.start || !fields.end) return { error: 'Title and schedule are required.' }
    if (fields.end < fields.start) return { error: 'End date must be on or after the start date.' }
    if (!(Number(fields.hours) > 0)) return { error: 'Hours must be positive.' }
    mutate((s) => {
      s.counters.activity += 1
      s.activities.push({ id: 'act' + s.counters.activity, status: 'Scheduled', ...fields, hours: Number(fields.hours) })
      for (const emp of s.accounts.filter((a) => a.role === 'Employee' && a.active))
        pushNotif(s, emp.id, 'Calendar', `New session posted: ${fields.title} (${fields.start}).`, 'act' + s.counters.activity)
    })
    return { ok: true }
  }

  const cancelActivity = (id) => {
    mutate((s) => {
      const a = s.activities.find((x) => x.id === id)
      if (a) a.status = a.status === 'Cancelled' ? 'Scheduled' : 'Cancelled'
    })
    return { ok: true }
  }

  // ── Notifications (FR-031) ──────────────────────────────────────────────────
  const markAllRead = () => mutate((s) => {
    for (const n of s.notifications) if (n.accountId === account.id) n.read = true
  })
  const markRead = (id) => mutate((s) => {
    const n = s.notifications.find((x) => x.id === id && x.accountId === account.id)
    if (n) n.read = true
  })

  // ── Admin (FR-004) ──────────────────────────────────────────────────────────
  const activateAccount = (accountId, role) => {
    if (account.role !== 'Admin') return { error: 'Only the administrator can activate accounts.' }
    mutate((s) => {
      const a = s.accounts.find((x) => x.id === accountId)
      a.active = true
      if (role) a.role = role
      if (role === 'OfficeHead' && !a.scopeUnitId) {
        const emp = s.employees.find((e) => e.id === a.employeeId)
        a.scopeUnitId = emp.unitId
      }
      pushNotif(s, a.id, 'Approval', 'Your COELDMS account was activated by OHRM. You can now sign in.', null)
    })
    return { ok: true }
  }

  const setRole = (accountId, role, scopeUnitId) => {
    if (account.role !== 'Admin') return { error: 'Only the administrator can assign roles.' }
    mutate((s) => {
      const a = s.accounts.find((x) => x.id === accountId)
      a.role = role
      a.scopeUnitId = role === 'OfficeHead' ? (scopeUnitId || a.scopeUnitId) : null
    })
    return { ok: true }
  }

  // ── Demo / sync controls (FR-008) ───────────────────────────────────────────
  const setSyncFailed = (failed) => mutate((s) => { s.sync.failed = failed })
  const retrySync = () => {
    setSyncing(true)
    setTimeout(() => {
      mutate((s) => { s.sync.failed = false; s.sync.lastSync = nowISO() })
      setSyncing(false)
      toast('success', 'Data synchronized with OHRM records.')
    }, 1100)
  }
  const resetDemo = () => {
    const fresh = buildSeed()
    setData(fresh)
    toast('success', 'Demo data restored to the seeded SRS scenarios.')
  }

  // ── Scoped selectors ────────────────────────────────────────────────────────
  const my = useMemo(() => {
    if (!employee) return { idps: [], apps: [], records: [], notifs: [] }
    return {
      idps: data.idps.filter((p) => p.employeeId === employee.id),
      apps: data.applications.filter((a) => a.employeeId === employee.id),
      records: data.records.filter((r) => r.employeeId === employee.id),
      notifs: data.notifications.filter((n) => n.accountId === account.id),
    }
  }, [data, employee, account])

  const searchAll = (q) => {
    const term = q.trim().toLowerCase()
    if (!term || !employee) return null
    const hit = (x) => x.toLowerCase().includes(term)
    const apps = my.apps.filter((a) => hit(a.title) || hit(a.ref || '') || hit(a.provider) || hit(a.state))
    const trainings = data.activities.filter((a) => hit(a.title) || hit(a.provider) || hit(a.type))
    const competencies = my.idps.flatMap((p) => p.competencies.filter((c) => hit(c.name) || hit(c.category)).map((c) => ({ ...c, year: p.year, idpId: p.id })))
    const records = my.records.filter((r) => hit(r.title) || hit(r.provider) || hit(r.type))
    return { apps, trainings, competencies, records, total: apps.length + trainings.length + competencies.length + records.length }
  }

  const value = {
    data, account, employee, my, toasts, syncing,
    toast, signIn, signUp, signOut, updateProfile, changePassword, setPrefs,
    saveIdp, submitIdp, reviewIdp,
    saveAppDraft, submitApplication, decideApplication, canDecide, reviseApplication, withdrawApplication,
    uploadCertificate, verifyCertificate, submitLAP,
    addActivity, cancelActivity, markAllRead, markRead, activateAccount, setRole,
    setSyncFailed, retrySync, resetDemo, searchAll,
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
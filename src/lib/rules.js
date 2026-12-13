// ─────────────────────────────────────────────────────────────────────────────
// COELDMS business rules — pure helpers traced to the ISY108 SRS.
// FR-003/FR-032 sign-up validation · FR-009/FR-011 IDP rules · FR-015/FR-017
// application eligibility · FR-029 LAP 5-day deadline. Unit-tested in rules.test.js
// ─────────────────────────────────────────────────────────────────────────────

export const ANNUAL_HOUR_TARGET = 40
export const MAX_COMPETENCIES = 5
export const LEAD_WORKING_DAYS = 10
export const LAP_DAYS = 5
export const MAX_FILE_MB = 5
export const MSU_DOMAIN = '@msunaawan.edu.ph'

export const STAGES = [
  { seq: 1, role: 'Applicant', label: 'Applicant', hint: 'Request prepared and submitted' },
  { seq: 2, role: 'OfficeHead', label: 'Office Head', hint: 'Unit endorsement' },
  { seq: 3, role: 'LDUnit', label: 'OHRM L&D Unit', hint: 'L&D verification' },
  { seq: 4, role: 'OVCAA_OVCFA', label: 'OVCAA / OVCFA', hint: 'Academic & budget review' },
  { seq: 5, role: 'Chancellor', label: 'Chancellor', hint: 'Final approval' },
]

export const CATEGORIES = ['Core', 'Functional', 'Leadership']
export const ACTIVITY_TYPES = ['Training', 'Seminar', 'Workshop', 'Practicum', 'Briefing']
export const MODALITIES = ['Face-to-face', 'Online', 'Hybrid']
export const FUNDING_SOURCES = ['OHRM L&D Fund', 'Office / Unit Fund', 'External Sponsor', 'Personal (No Cost to Government)']
export const EMPLOYMENT_TYPES = ['Permanent', 'Temporary', 'Casual', 'Contract of Service', 'Job Order']
export const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4']
export const LEVELS = [1, 2, 3, 4, 5]
export const LEVEL_LABELS = { 1: 'Basic', 2: 'Developing', 3: 'Proficient', 4: 'Advanced', 5: 'Expert' }

// ── Dates ────────────────────────────────────────────────────────────────────
export const toISODate = (d) => {
  const x = new Date(d)
  const p = (n) => String(n).padStart(2, '0')
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`
}
export const today = () => toISODate(new Date())
export const addDays = (iso, n) => {
  const d = new Date(iso + 'T00:00:00')
  d.setDate(d.getDate() + n)
  return toISODate(d)
}
export const isWeekend = (iso) => [0, 6].includes(new Date(iso + 'T00:00:00').getDay())

/** Count working days strictly after `from`, up to and including `to`. */
export function workingDaysBetween(from, to) {
  if (to <= from) return 0
  let count = 0
  let cur = addDays(from, 1)
  while (cur <= to) {
    if (!isWeekend(cur)) count++
    cur = addDays(cur, 1)
  }
  return count
}

/** Earliest application start date: at least 10 working days from today (FR-015). */
export function earliestStartDate(from = today()) {
  let cur = from
  let n = 0
  while (n < LEAD_WORKING_DAYS) {
    cur = addDays(cur, 1)
    if (!isWeekend(cur)) n++
  }
  return cur
}

export const lapDueDate = (completionDate) => addDays(completionDate, LAP_DAYS)

export const fmtDate = (iso) =>
  iso ? new Date(iso + (iso.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'

export const fmtDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—'

export const fmtRange = (a, b) => (a === b ? fmtDate(a) : `${fmtDate(a)} – ${fmtDate(b)}`)

export const fmtPeso = (n) =>
  '₱' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const fmtHours = (n) => `${Number(n) % 1 === 0 ? Number(n) : Number(n).toFixed(1)} h`

// ── Account validation (FR-001, FR-003, FR-005, FR-032) ───────────────────────
export const isMsuEmail = (email) => /^[^\s@]+@msunaawan\.edu\.ph$/i.test(String(email || '').trim())

export function passwordIssues(pw) {
  const issues = []
  if (!pw || pw.length < 8) issues.push('at least 8 characters')
  if (!/\d/.test(pw || '')) issues.push('one number')
  if (!/[^A-Za-z0-9]/.test(pw || '')) issues.push('one symbol')
  return issues
}
export const isStrongPassword = (pw) => passwordIssues(pw).length === 0

export function signUpErrors(form, accounts, employees) {
  const e = {}
  if (!form.firstName?.trim()) e.firstName = 'First name is required.'
  if (!form.lastName?.trim()) e.lastName = 'Last name is required.'
  if (!form.employeeCode?.trim()) e.employeeCode = 'Employee ID is required.'
  else if (employees.some((x) => x.code.toLowerCase() === form.employeeCode.trim().toLowerCase()))
    e.employeeCode = 'This Employee ID is already registered.'
  if (!form.employmentType) e.employmentType = 'Select your employment type.'
  if (!isMsuEmail(form.email)) e.email = 'Use your official MSU email (name@msunaawan.edu.ph).'
  else if (accounts.some((a) => a.email.toLowerCase() === form.email.trim().toLowerCase()))
    e.email = 'An account with this email already exists.'
  if (!form.unitId) e.unitId = 'Select your office / department.'
  if (!form.position?.trim()) e.position = 'Position is required.'
  const pw = passwordIssues(form.password)
  if (pw.length) e.password = 'Password needs ' + pw.join(', ') + '.'
  if (form.password !== form.confirm) e.confirm = 'Passwords do not match.'
  if (!form.consent) e.consent = 'Data-privacy consent is required before registration.'
  return e
}

// ── IDP rules (FR-009 … FR-014) ───────────────────────────────────────────────
export const idpTotalHours = (rows) => rows.reduce((s, r) => s + (Number(r.hours) || 0), 0)

export function idpRowIssues(row) {
  const e = {}
  if (!row.name?.trim()) e.name = 'Competency name is required.'
  if (!row.category) e.category = 'Select a category.'
  if (!row.current) e.current = 'Set the current level.'
  if (!row.target) e.target = 'Set the target level.'
  else if (Number(row.target) <= Number(row.current)) e.target = 'Target must exceed the current level.'
  if (!row.intervention?.trim()) e.intervention = 'Planned L&D intervention is required.'
  if (!row.quarter) e.quarter = 'Select a target quarter.'
  if (!(Number(row.hours) > 0)) e.hours = 'Hours must be positive.'
  return e
}

export function idpErrors(idp, { forSubmit = false } = {}) {
  const e = { rows: idp.competencies.map(idpRowIssues) }
  if (idp.competencies.length === 0) e.plan = 'Add at least one priority competency.'
  if (idp.competencies.length > MAX_COMPETENCIES) e.plan = `An IDP allows at most ${MAX_COMPETENCIES} competencies.`
  const total = idpTotalHours(idp.competencies)
  if (total > ANNUAL_HOUR_TARGET) e.hours = `Planned hours (${total}) exceed the ${ANNUAL_HOUR_TARGET}-hour annual target.`
  if (forSubmit && !idp.justification?.trim()) e.justification = 'A development justification is required before submission.'
  return e
}

export const idpIsValid = (idp, opts) => {
  const e = idpErrors(idp, opts)
  return !e.plan && !e.hours && !e.justification && e.rows.every((r) => Object.keys(r).length === 0)
}

// ── Application eligibility (FR-015 … FR-021) ─────────────────────────────────
/** Hours reserved by applications that still hold an allocation (Returned keeps its reservation; Withdrawn releases it — FR-021). */
export function reservedHours(applications, idpId, excludeAppId = null) {
  return applications
    .filter((a) => a.idpId === idpId && a.id !== excludeAppId && ['InReview', 'Approved', 'Returned'].includes(a.state))
    .reduce((s, a) => s + Number(a.hours || 0), 0)
}

export function applicationErrors(app, { idp, applications, from = today() }) {
  const e = {}
  if (!idp || idp.state !== 'Approved') e.idp = 'An approved IDP for the target year is required before applying.'
  if (!app.competencyId) e.competencyId = 'Link this application to a competency gap from your approved IDP.'
  if (!app.title?.trim()) e.title = 'Activity title is required.'
  if (!app.type) e.type = 'Select the activity type.'
  if (!app.provider?.trim()) e.provider = 'Provider / organizer is required.'
  if (!app.modality) e.modality = 'Select the modality.'
  if (!app.start) e.start = 'Start date is required.'
  if (!app.end) e.end = 'End date is required.'
  else if (app.start && app.end < app.start) e.end = 'End date must be on or after the start date.'
  if (app.start && workingDaysBetween(from, app.start) < LEAD_WORKING_DAYS)
    e.start = `Applications need at least ${LEAD_WORKING_DAYS} working days of lead time (earliest: ${fmtDate(earliestStartDate(from))}).`
  if (!(Number(app.hours) > 0)) e.hours = 'Hours must be positive.'
  else if (idp) {
    const remaining = ANNUAL_HOUR_TARGET - reservedHours(applications, idp.id, app.id)
    if (Number(app.hours) > remaining)
      e.hours = `Exceeds the remaining IDP allocation (${remaining} h of ${ANNUAL_HOUR_TARGET} h).`
  }
  if (!app.funding) e.funding = 'Select the funding source.'
  if (app.cost === '' || app.cost == null || Number(app.cost) < 0) e.cost = 'Enter the estimated cost (0 if none).'
  if (!app.outcomes?.trim()) e.outcomes = 'Describe the expected outcomes.'
  if (!app.doc) e.doc = 'Attach the official invitation or program brochure.'
  return e
}

export const applicationIsValid = (app, ctx) => Object.keys(applicationErrors(app, ctx)).length === 0

// ── Files (FR-016, FR-027) ────────────────────────────────────────────────────
export const ACCEPTED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png']
export function fileIssue(file) {
  if (!file) return 'Choose a file to upload.'
  if (!ACCEPTED_FILE_TYPES.includes(file.type)) return 'Only PDF, JPG, or PNG files are accepted.'
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `File exceeds the ${MAX_FILE_MB} MB size limit.`
  return null
}

// ── LAP compliance (FR-029) ───────────────────────────────────────────────────
export const lapCompliance = (completionDate, submittedISO) =>
  toISODate(new Date(submittedISO)) <= lapDueDate(completionDate) ? 'OnTime' : 'Overdue'

// ── Reference numbers (FR-017, FR-022) ────────────────────────────────────────
export const nextRef = (prefix, year, n) => `${prefix}-${year}-${String(n).padStart(4, '0')}`

export function authenticityCode(seed) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let x = seed
  let out = ''
  for (let i = 0; i < 12; i++) {
    x = (x * 1103515245 + 12345) % 2147483648
    out += alphabet[x % alphabet.length]
    if (i === 3 || i === 7) out += '-'
  }
  return out
}

// ── Calendar export (FR-025) ──────────────────────────────────────────────────
export function sessionsToCSV(sessions) {
  const head = ['Title', 'Type', 'Provider', 'Host', 'Start Date', 'End Date', 'Hours', 'Venue', 'Status']
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = sessions.map((s) => [s.title, s.type, s.provider, s.scope === 'OHRM' ? 'OHRM' : 'College/Unit', s.start, s.end, s.hours, s.venue || '', s.status].map(esc).join(','))
  return [head.map(esc).join(','), ...lines].join('\r\n')
}

export function downloadText(filename, text, mime = 'text/plain') {
  const blob = new Blob([text], { type: mime + ';charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
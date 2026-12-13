// Unit tests for the COELDMS business rules — traced to the ISY108 SRS.
import { describe, it, expect } from 'vitest'
import {
  ANNUAL_HOUR_TARGET, MAX_COMPETENCIES, LEAD_WORKING_DAYS,
  isMsuEmail, passwordIssues, isStrongPassword, signUpErrors,
  idpTotalHours, idpRowIssues, idpErrors, idpIsValid,
  reservedHours, applicationErrors, applicationIsValid,
  workingDaysBetween, earliestStartDate, lapDueDate, lapCompliance,
  fileIssue, nextRef, authenticityCode, sessionsToCSV, addDays,
} from './rules.js'

// ── FR-003 / FR-032: account validation ──────────────────────────────────────
describe('MSU email domain (FR-003)', () => {
  it('accepts official MSU Naawan addresses', () => {
    expect(isMsuEmail('maria.santos@msunaawan.edu.ph')).toBe(true)
    expect(isMsuEmail(' JUAN@MSUNAAWAN.EDU.PH ')).toBe(true)
  })
  it('rejects personal and look-alike domains', () => {
    expect(isMsuEmail('maria@gmail.com')).toBe(false)
    expect(isMsuEmail('maria@msunaawan.edu.ph.fake.com')).toBe(false)
    expect(isMsuEmail('maria@msu-naawan.edu.ph')).toBe(false)
    expect(isMsuEmail('')).toBe(false)
  })
})

describe('password policy (FR-032)', () => {
  it('requires 8+ characters, a number, and a symbol', () => {
    expect(isStrongPassword('Msu#2026')).toBe(true)
    expect(passwordIssues('short1!')).toContain('at least 8 characters')
    expect(passwordIssues('NoNumbers!')).toContain('one number')
    expect(passwordIssues('NoSymbols1')).toContain('one symbol')
  })
})

describe('sign-up validation (FR-003)', () => {
  const accounts = [{ email: 'maria.santos@msunaawan.edu.ph' }]
  const employees = [{ code: 'EMP-2024-0042' }]
  const valid = {
    firstName: 'Juan', lastName: 'Dela Cruz', employeeCode: 'EMP-2026-0001',
    employmentType: 'Permanent', email: 'juan.dc@msunaawan.edu.ph', unitId: 'u1',
    position: 'Clerk II', password: 'Msu#2026', confirm: 'Msu#2026', consent: true,
  }
  it('passes a complete, unique registration', () => {
    expect(signUpErrors(valid, accounts, employees)).toEqual({})
  })
  it('blocks duplicate email and duplicate Employee ID', () => {
    const e = signUpErrors({ ...valid, email: 'MARIA.SANTOS@msunaawan.edu.ph', employeeCode: 'emp-2024-0042' }, accounts, employees)
    expect(e.email).toMatch(/already exists/)
    expect(e.employeeCode).toMatch(/already registered/)
  })
  it('requires privacy consent and matching passwords', () => {
    const e = signUpErrors({ ...valid, consent: false, confirm: 'different1!' }, accounts, employees)
    expect(e.consent).toBeTruthy()
    expect(e.confirm).toMatch(/do not match/)
  })
})

// ── FR-009 … FR-014: IDP rules ───────────────────────────────────────────────
const row = (over = {}) => ({
  name: 'Data analysis', category: 'Functional', current: 2, target: 4,
  intervention: 'Advanced spreadsheet training', quarter: 'Q2', hours: 12, ...over,
})
const idp = (rows, over = {}) => ({ justification: 'Supports OHRM reporting workload.', competencies: rows, ...over })

describe('IDP rules (FR-009–FR-014)', () => {
  it('allows at most 5 competencies', () => {
    const six = idp(Array.from({ length: MAX_COMPETENCIES + 1 }, () => row({ hours: 4 })))
    expect(idpErrors(six).plan).toMatch(/at most 5/)
    expect(idpIsValid(idp(Array.from({ length: 5 }, () => row({ hours: 8 }))))).toBe(true)
  })
  it('blocks plans over the 40-hour annual target', () => {
    const over = idp([row({ hours: 24 }), row({ hours: 20 })])
    expect(idpTotalHours(over.competencies)).toBe(44)
    expect(idpErrors(over).hours).toMatch(/exceed the 40-hour/)
    expect(idpIsValid(idp([row({ hours: ANNUAL_HOUR_TARGET })]))).toBe(true)
  })
  it('requires target level to exceed current level', () => {
    expect(idpRowIssues(row({ current: 3, target: 3 })).target).toBeTruthy()
    expect(idpRowIssues(row({ current: 3, target: 2 })).target).toBeTruthy()
    expect(idpRowIssues(row()).target).toBeUndefined()
  })
  it('requires a justification before submission, but not for drafts', () => {
    const draft = idp([row()], { justification: '' })
    expect(idpErrors(draft).justification).toBeUndefined()
    expect(idpErrors(draft, { forSubmit: true }).justification).toBeTruthy()
  })
  it('rejects an empty plan', () => {
    expect(idpErrors(idp([])).plan).toBeTruthy()
  })
})

// ── FR-015 / FR-017 / FR-021: application eligibility ────────────────────────
describe('10-working-day lead time (FR-015)', () => {
  it('counts working days excluding weekends', () => {
    // Mon 2026-01-05 → Mon 2026-01-19 spans exactly 10 working days
    expect(workingDaysBetween('2026-01-05', '2026-01-19')).toBe(LEAD_WORKING_DAYS)
    expect(workingDaysBetween('2026-01-09', '2026-01-12')).toBe(1) // Fri → Mon
    expect(workingDaysBetween('2026-01-10', '2026-01-11')).toBe(0) // weekend only
  })
  it('earliest start skips weekends', () => {
    expect(earliestStartDate('2026-01-05')).toBe('2026-01-19')
  })
})

describe('IDP hour reservation (FR-017, FR-021)', () => {
  const apps = [
    { id: 'a1', idpId: 'p1', hours: 12, state: 'InReview' },
    { id: 'a2', idpId: 'p1', hours: 8, state: 'Approved' },
    { id: 'a3', idpId: 'p1', hours: 8, state: 'Returned' },
    { id: 'a4', idpId: 'p1', hours: 8, state: 'Withdrawn' },
    { id: 'a5', idpId: 'p2', hours: 16, state: 'InReview' },
  ]
  it('InReview, Approved, and Returned hold hours; Withdrawn releases them', () => {
    expect(reservedHours(apps, 'p1')).toBe(28)
  })
  it('excludes the application being revised and other IDPs', () => {
    expect(reservedHours(apps, 'p1', 'a3')).toBe(20)
    expect(reservedHours(apps, 'p2')).toBe(16)
  })
})

describe('application validation (FR-015–FR-021)', () => {
  const approvedIdp = { id: 'p1', state: 'Approved' }
  const from = '2026-01-05'
  const app = {
    id: 'new', competencyId: 'c1', title: 'Advanced Spreadsheet Training', type: 'Training',
    provider: 'OHRM L&D Unit', modality: 'Face-to-face', start: '2026-01-19', end: '2026-01-20',
    hours: 12, funding: 'OHRM L&D Fund', cost: 1500, outcomes: 'Automate monthly reports.',
    doc: { name: 'invitation.pdf', size: 1000, type: 'application/pdf' },
  }
  const ctx = { idp: approvedIdp, applications: [], from }
  it('accepts a complete application with sufficient lead time', () => {
    expect(applicationIsValid(app, ctx)).toBe(true)
  })
  it('locks applications without an approved IDP', () => {
    expect(applicationErrors(app, { ...ctx, idp: null }).idp).toBeTruthy()
    expect(applicationErrors(app, { ...ctx, idp: { id: 'p1', state: 'Submitted' } }).idp).toBeTruthy()
  })
  it('rejects start dates inside the lead-time window', () => {
    expect(applicationErrors({ ...app, start: '2026-01-16', end: '2026-01-16' }, ctx).start).toMatch(/10 working days/)
  })
  it('rejects end dates before the start date', () => {
    expect(applicationErrors({ ...app, end: '2026-01-18' }, ctx).end).toBeTruthy()
  })
  it('enforces the remaining IDP allocation', () => {
    const held = [{ id: 'x', idpId: 'p1', hours: 32, state: 'Approved' }]
    expect(applicationErrors(app, { ...ctx, applications: held }).hours).toMatch(/remaining IDP allocation \(8 h/)
    expect(applicationIsValid({ ...app, hours: 8 }, { ...ctx, applications: held })).toBe(true)
  })
  it('requires the invitation attachment', () => {
    expect(applicationErrors({ ...app, doc: null }, ctx).doc).toBeTruthy()
  })
})

// ── FR-016 / FR-027: file uploads ────────────────────────────────────────────
describe('file validation (FR-016, FR-027)', () => {
  it('accepts PDF/JPG/PNG up to 5 MB', () => {
    expect(fileIssue({ type: 'application/pdf', size: 4 * 1024 * 1024 })).toBeNull()
    expect(fileIssue({ type: 'image/png', size: 1024 })).toBeNull()
  })
  it('rejects other types and oversized files', () => {
    expect(fileIssue({ type: 'application/zip', size: 10 })).toMatch(/PDF, JPG, or PNG/)
    expect(fileIssue({ type: 'application/pdf', size: 6 * 1024 * 1024 })).toMatch(/5 MB/)
    expect(fileIssue(null)).toBeTruthy()
  })
})

// ── FR-029: LAP deadline ─────────────────────────────────────────────────────
describe('LAP 5-day deadline (FR-029)', () => {
  it('is due 5 days after completion', () => {
    expect(lapDueDate('2026-01-10')).toBe('2026-01-15')
    expect(addDays('2026-01-30', 5)).toBe('2026-02-04')
  })
  it('marks submission on the due date OnTime and later Overdue', () => {
    expect(lapCompliance('2026-01-10', '2026-01-15T09:00:00')).toBe('OnTime')
    expect(lapCompliance('2026-01-10', '2026-01-16T09:00:00')).toBe('Overdue')
  })
})

// ── FR-017 / FR-022: reference numbers & authenticity ────────────────────────
describe('reference numbers (FR-017, FR-022)', () => {
  it('formats tracking and permit references with zero padding', () => {
    expect(nextRef('LD', 2026, 39)).toBe('LD-2026-0039')
    expect(nextRef('ATA', 2026, 7)).toBe('ATA-2026-0007')
  })
  it('generates deterministic grouped authenticity codes', () => {
    const a = authenticityCode(20260038)
    expect(a).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
    expect(authenticityCode(20260038)).toBe(a)
    expect(authenticityCode(20260039)).not.toBe(a)
  })
})

// ── FR-025: calendar export ──────────────────────────────────────────────────
describe('calendar CSV export (FR-025)', () => {
  it('exports a header row and escapes quotes', () => {
    const csv = sessionsToCSV([{ title: 'Seminar "A"', type: 'Seminar', provider: 'CSC', scope: 'OHRM', start: '2026-02-01', end: '2026-02-01', hours: 8, venue: 'AVR', status: 'Scheduled' }])
    const lines = csv.split('\r\n')
    expect(lines[0]).toContain('"Title"')
    expect(lines[1]).toContain('"Seminar ""A"""')
    expect(lines[1]).toContain('"OHRM"')
  })
})
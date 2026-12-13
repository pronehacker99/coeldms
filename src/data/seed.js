// ─────────────────────────────────────────────────────────────────────────────
// COELDMS mock data — aligned with ISY108 SRS §8 data entities and the approved
// prototype scenarios: approved IDP, no IDP, returned IDP, submitted IDP,
// in-review / returned / approved / draft applications, issued permits,
// verified & pending certificates, on-time & overdue LAPs, pending activation.
// Dates are generated relative to "today" so every rule stays demonstrable.
// ─────────────────────────────────────────────────────────────────────────────
import { addDays, today, lapDueDate, authenticityCode, STAGES } from '../lib/rules.js'

const d = (n) => addDays(today(), n)
const t = (n, h = 9) => `${d(n)}T${String(h).padStart(2, '0')}:15:00`

const stagesFor = (decisions = []) =>
  STAGES.map((s, i) => ({
    seq: s.seq,
    role: s.role,
    label: s.label,
    decision: decisions[i]?.decision || null,
    by: decisions[i]?.by || null,
    at: decisions[i]?.at || null,
    remarks: decisions[i]?.remarks || null,
  }))

export const DEMO_PASSWORD = 'Msu#2026'

export function buildSeed() {
  const units = [
    { id: 'u1', name: 'Office of Human Resource Management', short: 'OHRM' },
    { id: 'u2', name: 'Office of the Campus Registrar', short: 'Registrar' },
    { id: 'u3', name: 'College of Fisheries', short: 'CF' },
    { id: 'u4', name: 'College of Arts and Sciences', short: 'CAS' },
    { id: 'u5', name: 'Office of the Vice Chancellor for Academic Affairs', short: 'OVCAA' },
    { id: 'u6', name: 'Office of the Chancellor', short: 'OC' },
  ]

  const employees = [
    { id: 'e1', code: 'EMP-2024-0042', name: 'Maria L. Santos', email: 'maria.santos@msunaawan.edu.ph', position: 'Administrative Assistant II', employmentType: 'Permanent', unitId: 'u1', mobile: '0917 442 8810', photo: null },
    { id: 'e2', code: 'EMP-2023-0107', name: 'Juan M. dela Cruz', email: 'juan.delacruz@msunaawan.edu.ph', position: 'Information Technology Officer I', employmentType: 'Permanent', unitId: 'u4', mobile: '0928 660 1473', photo: null },
    { id: 'e3', code: 'EMP-2022-0063', name: 'Ana P. Reyes', email: 'ana.reyes@msunaawan.edu.ph', position: 'Records Officer III', employmentType: 'Permanent', unitId: 'u2', mobile: '0906 218 5540', photo: null },
    { id: 'e4', code: 'EMP-2021-0028', name: 'Lorna T. Bautista', email: 'lorna.bautista@msunaawan.edu.ph', position: 'Administrative Aide VI', employmentType: 'Permanent', unitId: 'u1', mobile: '0915 733 2098', photo: null },
    { id: 'e5', code: 'EMP-2025-0011', name: 'Pedro S. Penduko', email: 'pedro.penduko@msunaawan.edu.ph', position: 'Project Development Officer I', employmentType: 'Contract of Service', unitId: 'u3', mobile: '0949 887 3321', photo: null },
    { id: 'e6', code: 'EMP-2010-0003', name: 'Dr. Ricardo G. Lim', email: 'ricardo.lim@msunaawan.edu.ph', position: 'OHRM Director', employmentType: 'Permanent', unitId: 'u1', mobile: '0917 300 5512', photo: null },
    { id: 'e7', code: 'EMP-2015-0019', name: 'Grace D. Fernandez', email: 'grace.fernandez@msunaawan.edu.ph', position: 'L&D Officer II', employmentType: 'Permanent', unitId: 'u1', mobile: '0921 445 7789', photo: null },
    { id: 'e8', code: 'EMP-2008-0007', name: 'Dr. Elena V. Cruz', email: 'elena.cruz@msunaawan.edu.ph', position: 'Vice Chancellor for Academic Affairs', employmentType: 'Permanent', unitId: 'u5', mobile: '0918 224 6670', photo: null },
    { id: 'e9', code: 'EMP-2005-0001', name: 'Dr. Alicia R. Ramos', email: 'alicia.ramos@msunaawan.edu.ph', position: 'Chancellor', employmentType: 'Permanent', unitId: 'u6', mobile: '0917 118 0042', photo: null },
    { id: 'e10', code: 'EMP-2012-0014', name: 'Samuel A. Adlawan', email: 'admin.ohrm@msunaawan.edu.ph', position: 'HR Systems Administrator', employmentType: 'Permanent', unitId: 'u1', mobile: '0933 501 8874', photo: null },
  ]

  const prefs = { Approval: true, IDP: true, LAP: true, Calendar: false }
  const accounts = [
    { id: 'a1', employeeId: 'e1', email: 'maria.santos@msunaawan.edu.ph', password: DEMO_PASSWORD, role: 'Employee', scopeUnitId: null, active: true, prefs: { ...prefs } },
    { id: 'a2', employeeId: 'e2', email: 'juan.delacruz@msunaawan.edu.ph', password: DEMO_PASSWORD, role: 'Employee', scopeUnitId: null, active: true, prefs: { ...prefs } },
    { id: 'a3', employeeId: 'e3', email: 'ana.reyes@msunaawan.edu.ph', password: DEMO_PASSWORD, role: 'Employee', scopeUnitId: null, active: true, prefs: { ...prefs } },
    { id: 'a4', employeeId: 'e4', email: 'lorna.bautista@msunaawan.edu.ph', password: DEMO_PASSWORD, role: 'Employee', scopeUnitId: null, active: true, prefs: { ...prefs } },
    { id: 'a5', employeeId: 'e5', email: 'pedro.penduko@msunaawan.edu.ph', password: DEMO_PASSWORD, role: 'Employee', scopeUnitId: null, active: false, prefs: { ...prefs } },
    { id: 'a6', employeeId: 'e6', email: 'ricardo.lim@msunaawan.edu.ph', password: DEMO_PASSWORD, role: 'OfficeHead', scopeUnitId: 'u1', active: true, prefs: { ...prefs } },
    { id: 'a7', employeeId: 'e7', email: 'grace.fernandez@msunaawan.edu.ph', password: DEMO_PASSWORD, role: 'LDUnit', scopeUnitId: null, active: true, prefs: { ...prefs } },
    { id: 'a8', employeeId: 'e8', email: 'elena.cruz@msunaawan.edu.ph', password: DEMO_PASSWORD, role: 'OVCAA_OVCFA', scopeUnitId: null, active: true, prefs: { ...prefs } },
    { id: 'a9', employeeId: 'e9', email: 'alicia.ramos@msunaawan.edu.ph', password: DEMO_PASSWORD, role: 'Chancellor', scopeUnitId: null, active: true, prefs: { ...prefs } },
    { id: 'a10', employeeId: 'e10', email: 'admin.ohrm@msunaawan.edu.ph', password: DEMO_PASSWORD, role: 'Admin', scopeUnitId: null, active: true, prefs: { ...prefs } },
  ]

  const idps = [
    {
      id: 'idp1', employeeId: 'e1', year: 2026, state: 'Approved',
      justification: 'My 2025 IPCR competency assessment flagged gaps in records digitization, spreadsheet-based data management, public communication, and supervisory readiness. This plan sequences functional trainings in the first half of 2026 and leadership development in the second half, within the 40-hour annual L&D target, to prepare me for expanded HR records and supervision duties.',
      submittedAt: t(-60), reviewedBy: 'a7', remarks: null,
      competencies: [
        { id: 'c1', name: 'Records Digitization', category: 'Functional', current: 2, target: 4, intervention: 'Workshop on Digital Records Management', quarter: 'Q1', hours: 8 },
        { id: 'c2', name: 'Public Service Communication', category: 'Core', current: 3, target: 4, intervention: 'Seminar on Effective Public Communication', quarter: 'Q2', hours: 8 },
        { id: 'c3', name: 'Data Management with Spreadsheets', category: 'Functional', current: 2, target: 4, intervention: 'Advanced Spreadsheet Training', quarter: 'Q2', hours: 12 },
        { id: 'c4', name: 'Supervisory Leadership', category: 'Leadership', current: 1, target: 3, intervention: 'Basic Supervisory Development Course', quarter: 'Q3', hours: 12 },
      ],
      trail: [
        { at: t(-62), actor: 'Maria L. Santos', action: 'Draft created' },
        { at: t(-60), actor: 'Maria L. Santos', action: 'Submitted for review' },
        { at: t(-55), actor: 'Grace D. Fernandez (OHRM L&D Unit)', action: 'Approved', remarks: 'Aligned with IPCR gaps and the 40-hour target. Endorsed for 2026 implementation.' },
      ],
    },
    {
      id: 'idp2', employeeId: 'e3', year: 2026, state: 'Returned',
      justification: 'To strengthen records management and frontline service delivery in the Registrar’s Office.',
      submittedAt: t(-9), reviewedBy: 'a7',
      remarks: 'Please align each intervention with the identified IPCR gap, indicate the target quarter for every row, and re-check the planned hours against the 40-hour annual target. Row 2 currently repeats the Q1 intervention of Row 1.',
      competencies: [
        { id: 'c5', name: 'Electronic Records Management', category: 'Functional', current: 2, target: 4, intervention: 'Records Digitization Practicum', quarter: 'Q2', hours: 8 },
        { id: 'c6', name: 'Frontline Service Excellence', category: 'Core', current: 2, target: 3, intervention: 'Customer Service Excellence Seminar', quarter: 'Q1', hours: 8 },
        { id: 'c7', name: 'Disaster Preparedness for Records', category: 'Functional', current: 1, target: 3, intervention: 'Occupational Safety and Health Seminar', quarter: 'Q3', hours: 4 },
      ],
      trail: [
        { at: t(-11), actor: 'Ana P. Reyes', action: 'Draft created' },
        { at: t(-9), actor: 'Ana P. Reyes', action: 'Submitted for review' },
        { at: t(-2), actor: 'Grace D. Fernandez (OHRM L&D Unit)', action: 'Returned', remarks: 'Please align each intervention with the identified IPCR gap, indicate the target quarter for every row, and re-check the planned hours against the 40-hour annual target. Row 2 currently repeats the Q1 intervention of Row 1.' },
      ],
    },
    {
      id: 'idp3', employeeId: 'e4', year: 2026, state: 'Submitted',
      justification: 'Following my IPCR review, I aim to improve office administration, written communication, and basic data handling to support the OHRM front desk and documentation workload.',
      submittedAt: t(-1), reviewedBy: null, remarks: null,
      competencies: [
        { id: 'c8', name: 'Business Writing', category: 'Core', current: 2, target: 4, intervention: 'Research Writing Workshop', quarter: 'Q2', hours: 16 },
        { id: 'c9', name: 'Frontline Service Excellence', category: 'Core', current: 2, target: 3, intervention: 'Customer Service Excellence Seminar', quarter: 'Q1', hours: 8 },
        { id: 'c10', name: 'Data Privacy Compliance', category: 'Functional', current: 2, target: 3, intervention: 'Data Privacy Act Briefing', quarter: 'Q1', hours: 4 },
      ],
      trail: [
        { at: t(-3), actor: 'Lorna T. Bautista', action: 'Draft created' },
        { at: t(-1), actor: 'Lorna T. Bautista', action: 'Submitted for review' },
      ],
    },
    {
      id: 'idp4', employeeId: 'e1', year: 2025, state: 'Approved',
      justification: 'Foundational records management and service competencies for my first year in OHRM.',
      submittedAt: '2025-01-20T09:00:00', reviewedBy: 'a7', remarks: null,
      competencies: [
        { id: 'c11', name: 'Basic Records Management', category: 'Functional', current: 1, target: 3, intervention: 'Basic Records Management Course', quarter: 'Q3', hours: 8 },
        { id: 'c12', name: 'Client Relations', category: 'Core', current: 2, target: 3, intervention: 'Frontline Service Briefing', quarter: 'Q4', hours: 4 },
      ],
      trail: [
        { at: '2025-01-20T09:00:00', actor: 'Maria L. Santos', action: 'Submitted for review' },
        { at: '2025-01-27T10:30:00', actor: 'Grace D. Fernandez (OHRM L&D Unit)', action: 'Approved' },
      ],
    },
  ]

  const activities = [
    { id: 'act1', title: 'Advanced Spreadsheet Training', type: 'Training', provider: 'OHRM L&D Unit', scope: 'OHRM', unitId: 'u1', start: d(18), end: d(19), hours: 12, venue: 'OHRM Training Hall, MSU Naawan', status: 'Scheduled' },
    { id: 'act2', title: 'Seminar on Effective Public Communication', type: 'Seminar', provider: 'Civil Service Commission – Region X', scope: 'OHRM', unitId: 'u1', start: d(32), end: d(32), hours: 8, venue: 'MSU Naawan AVR', status: 'Scheduled' },
    { id: 'act3', title: 'New Employee Orientation Briefing', type: 'Briefing', provider: 'OHRM L&D Unit', scope: 'OHRM', unitId: 'u1', start: d(6), end: d(6), hours: 4, venue: 'OHRM Conference Room', status: 'Scheduled' },
    { id: 'act4', title: 'Basic Supervisory Development Course', type: 'Training', provider: 'Civil Service Commission – Region X', scope: 'OHRM', unitId: 'u1', start: d(45), end: d(47), hours: 16, venue: 'Cagayan de Oro (off-campus)', status: 'Scheduled' },
    { id: 'act5', title: 'Research Writing Workshop', type: 'Workshop', provider: 'MSU Naawan RDE Office', scope: 'CollegeUnit', unitId: 'u4', start: d(12), end: d(13), hours: 16, venue: 'CAS Faculty Room', status: 'Scheduled' },
    { id: 'act6', title: 'Occupational Safety and Health Seminar', type: 'Seminar', provider: 'DOLE Region X', scope: 'OHRM', unitId: 'u1', start: d(9), end: d(9), hours: 4, venue: 'MSU Naawan AVR', status: 'Scheduled' },
    { id: 'act7', title: 'Records Digitization Practicum', type: 'Practicum', provider: 'National Archives of the Philippines', scope: 'CollegeUnit', unitId: 'u2', start: d(25), end: d(25), hours: 8, venue: 'Registrar’s Office Records Vault', status: 'Scheduled' },
    { id: 'act8', title: 'Data Privacy Act Briefing', type: 'Briefing', provider: 'OHRM L&D Unit', scope: 'OHRM', unitId: 'u1', start: d(-30), end: d(-30), hours: 4, venue: 'OHRM Conference Room', status: 'Scheduled' },
    { id: 'act9', title: 'Workshop on Digital Records Management', type: 'Workshop', provider: 'National Archives of the Philippines', scope: 'OHRM', unitId: 'u1', start: d(-12), end: d(-11), hours: 8, venue: 'MSU Naawan Learning Commons', status: 'Scheduled' },
    { id: 'act10', title: 'Customer Service Excellence Seminar', type: 'Seminar', provider: 'Development Academy of the Philippines', scope: 'CollegeUnit', unitId: 'u2', start: d(3), end: d(3), hours: 8, venue: 'Registrar’s Office Conference Room', status: 'Scheduled' },
    { id: 'act11', title: 'Year-End Assessment Briefing', type: 'Briefing', provider: 'OHRM L&D Unit', scope: 'OHRM', unitId: 'u1', start: d(-5), end: d(-5), hours: 2, venue: 'OHRM Conference Room', status: 'Scheduled' },
    { id: 'act12', title: 'Grant Proposal Writing Workshop', type: 'Workshop', provider: 'CHED Region X', scope: 'CollegeUnit', unitId: 'u4', start: d(40), end: d(40), hours: 16, venue: 'CAS Faculty Room', status: 'Scheduled' },
    { id: 'act13', title: 'Coastal Resource Management Practicum', type: 'Practicum', provider: 'BFAR Region X', scope: 'CollegeUnit', unitId: 'u3', start: d(15), end: d(15), hours: 8, venue: 'Naawan Bay field station', status: 'Cancelled' },
    { id: 'act14', title: 'Basic Records Management Course', type: 'Training', provider: 'National Archives of the Philippines', scope: 'OHRM', unitId: 'u1', start: '2025-08-14', end: '2025-08-14', hours: 8, venue: 'MSU Naawan AVR', status: 'Scheduled' },
  ]

  const applications = [
    {
      id: 'app1', ref: 'LD-2026-0038', employeeId: 'e1', idpId: 'idp1', competencyId: 'c3', activityId: 'act1',
      title: 'Advanced Spreadsheet Training', type: 'Training', provider: 'OHRM L&D Unit', modality: 'Face-to-face',
      start: d(18), end: d(19), hours: 12, funding: 'OHRM L&D Fund', cost: 1500,
      outcomes: 'Automate the monthly L&D attendance consolidation using pivot tables and lookup functions; reduce spreadsheet preparation time for OHRM reports.',
      doc: { name: 'Invitation-Advanced-Spreadsheet-Training.pdf', size: 482301, type: 'application/pdf' },
      stage: 3, state: 'InReview', submittedAt: t(-6), response: null,
      stages: stagesFor([
        { decision: 'Endorsed', by: 'Maria L. Santos', at: t(-6) },
        { decision: 'Endorsed', by: 'Dr. Ricardo G. Lim', at: t(-4), remarks: 'Endorsed. The training supports the OHRM reporting workload.' },
      ]),
    },
    {
      id: 'app2', ref: 'LD-2026-0031', employeeId: 'e1', idpId: 'idp1', competencyId: 'c2', activityId: 'act2',
      title: 'Seminar on Effective Public Communication', type: 'Seminar', provider: 'Civil Service Commission – Region X', modality: 'Face-to-face',
      start: d(32), end: d(32), hours: 8, funding: 'OHRM L&D Fund', cost: 2500,
      outcomes: 'Apply frontline communication standards when accommodating employee L&D queries at the OHRM desk.',
      doc: { name: 'Program-Public-Communication-Seminar.pdf', size: 391220, type: 'application/pdf' },
      stage: 2, state: 'Returned', submittedAt: t(-8), response: null,
      stages: stagesFor([
        { decision: 'Endorsed', by: 'Maria L. Santos', at: t(-8) },
        { decision: 'Returned', by: 'Dr. Ricardo G. Lim', at: t(-3), remarks: 'Please attach the official CSC invitation letter (the current file is only the draft program) and confirm the schedule does not overlap the year-end inventory week.' },
      ]),
    },
    {
      id: 'app3', ref: 'LD-2026-0024', employeeId: 'e1', idpId: 'idp1', competencyId: 'c1', activityId: 'act9',
      title: 'Workshop on Digital Records Management', type: 'Workshop', provider: 'National Archives of the Philippines', modality: 'Face-to-face',
      start: d(-12), end: d(-11), hours: 8, funding: 'OHRM L&D Fund', cost: 1200,
      outcomes: 'Digitize the 2024–2025 L&D participation files using the National Archives naming and metadata standards.',
      doc: { name: 'NAP-Digital-Records-Invitation.pdf', size: 512044, type: 'application/pdf' },
      stage: 5, state: 'Approved', submittedAt: t(-26), response: null,
      stages: stagesFor([
        { decision: 'Endorsed', by: 'Maria L. Santos', at: t(-26) },
        { decision: 'Endorsed', by: 'Dr. Ricardo G. Lim', at: t(-24) },
        { decision: 'Endorsed', by: 'Grace D. Fernandez', at: t(-22), remarks: 'Verified against approved IDP gap c1.' },
        { decision: 'Endorsed', by: 'Dr. Elena V. Cruz', at: t(-19) },
        { decision: 'Approved', by: 'Dr. Alicia R. Ramos', at: t(-15) },
      ]),
    },
    {
      id: 'app4', ref: 'LD-2026-0012', employeeId: 'e1', idpId: 'idp1', competencyId: 'c1', activityId: 'act8',
      title: 'Data Privacy Act Briefing', type: 'Briefing', provider: 'OHRM L&D Unit', modality: 'Hybrid',
      start: d(-30), end: d(-30), hours: 4, funding: 'OHRM L&D Fund', cost: 0,
      outcomes: 'Handle employee L&D records in line with RA 10173 and the institutional privacy notice.',
      doc: { name: 'DPA-Briefing-Memo.pdf', size: 204118, type: 'application/pdf' },
      stage: 5, state: 'Approved', submittedAt: t(-45), response: null,
      stages: stagesFor([
        { decision: 'Endorsed', by: 'Maria L. Santos', at: t(-45) },
        { decision: 'Endorsed', by: 'Dr. Ricardo G. Lim', at: t(-43) },
        { decision: 'Endorsed', by: 'Grace D. Fernandez', at: t(-41) },
        { decision: 'Endorsed', by: 'Dr. Elena V. Cruz', at: t(-38) },
        { decision: 'Approved', by: 'Dr. Alicia R. Ramos', at: t(-35) },
      ]),
    },
    {
      id: 'app5', ref: 'LD-2025-0017', employeeId: 'e1', idpId: 'idp4', competencyId: 'c11', activityId: 'act14',
      title: 'Basic Records Management Course', type: 'Training', provider: 'National Archives of the Philippines', modality: 'Face-to-face',
      start: '2025-08-14', end: '2025-08-14', hours: 8, funding: 'OHRM L&D Fund', cost: 900,
      outcomes: 'Apply the records lifecycle (creation, classification, retention, disposal) to OHRM files.',
      doc: { name: 'NAP-Basic-Records-Invitation.pdf', size: 355020, type: 'application/pdf' },
      stage: 5, state: 'Approved', submittedAt: '2025-07-14T09:15:00', response: null,
      stages: stagesFor([
        { decision: 'Endorsed', by: 'Maria L. Santos', at: '2025-07-14T09:15:00' },
        { decision: 'Endorsed', by: 'Dr. Ricardo G. Lim', at: '2025-07-16T10:00:00' },
        { decision: 'Endorsed', by: 'Grace D. Fernandez', at: '2025-07-18T14:20:00' },
        { decision: 'Endorsed', by: 'Dr. Elena V. Cruz', at: '2025-07-22T09:40:00' },
        { decision: 'Approved', by: 'Dr. Alicia R. Ramos', at: '2025-07-25T11:05:00' },
      ]),
    },
    {
      id: 'app6', ref: null, employeeId: 'e1', idpId: 'idp1', competencyId: 'c1', activityId: 'act7',
      title: 'Records Digitization Practicum', type: 'Practicum', provider: 'National Archives of the Philippines', modality: 'Face-to-face',
      start: d(25), end: d(25), hours: 8, funding: 'OHRM L&D Fund', cost: 600,
      outcomes: 'Hands-on scanning and indexing of the Registrar’s permanent records under NAP supervision.',
      doc: null, stage: 1, state: 'Draft', submittedAt: null, response: null,
      stages: stagesFor([]),
    },
  ]

  const permits = [
    { id: 'p1', applicationId: 'app3', no: 'ATA-2026-0024', code: authenticityCode(20260024), issuedAt: t(-15, 14), dueDate: lapDueDate(d(-11)) },
    { id: 'p2', applicationId: 'app4', no: 'ATA-2026-0012', code: authenticityCode(20260012), issuedAt: t(-35, 16), dueDate: lapDueDate(d(-30)) },
    { id: 'p3', applicationId: 'app5', no: 'ATA-2025-0017', code: authenticityCode(20250017), issuedAt: '2025-07-25T11:10:00', dueDate: '2025-08-19' },
  ]

  const records = [
    {
      id: 'r1', applicationId: 'app3', employeeId: 'e1', activityId: 'act9',
      title: 'Workshop on Digital Records Management', type: 'Workshop', provider: 'National Archives of the Philippines',
      completionDate: d(-11), hours: 8,
      certificate: null,
      lap: null,
    },
    {
      id: 'r2', applicationId: 'app4', employeeId: 'e1', activityId: 'act8',
      title: 'Data Privacy Act Briefing', type: 'Briefing', provider: 'OHRM L&D Unit',
      completionDate: d(-30), hours: 4,
      certificate: { name: 'DPA-Briefing-Certificate.pdf', size: 640221, type: 'application/pdf', uploadedAt: t(-28), state: 'Verified', verifiedBy: 'Grace D. Fernandez', verifiedAt: t(-25) },
      lap: { text: 'I will apply the data-minimization checklist to all L&D intake forms and coordinate with the DPO before publishing attendance sheets containing employee IDs.', submittedAt: t(-27), dueDate: lapDueDate(d(-30)), state: 'OnTime' },
    },
    {
      id: 'r3', applicationId: 'app5', employeeId: 'e1', activityId: 'act14',
      title: 'Basic Records Management Course', type: 'Training', provider: 'National Archives of the Philippines',
      completionDate: '2025-08-14', hours: 8,
      certificate: { name: 'NAP-Basic-Records-Certificate.pdf', size: 588013, type: 'application/pdf', uploadedAt: '2025-08-15T08:30:00', state: 'Verified', verifiedBy: 'Grace D. Fernandez', verifiedAt: '2025-08-18T10:00:00' },
      lap: { text: 'I will reorganize the OHRM 2020–2024 L&D folders using the NAP classification scheme and prepare a retention schedule proposal for the Records Officer.', submittedAt: '2025-08-16T13:45:00', dueDate: '2025-08-19', state: 'OnTime' },
    },
  ]

  const notifications = [
    { id: 'n1', accountId: 'a1', category: 'Approval', message: 'LD-2026-0038 was endorsed by the Office Head and is now with the OHRM L&D Unit (Stage 3).', ref: 'LD-2026-0038', createdAt: t(-4, 10), read: false, emailSent: true },
    { id: 'n2', accountId: 'a1', category: 'Approval', message: 'LD-2026-0031 was returned at Stage 2 with remarks. Revise and resubmit to continue the route.', ref: 'LD-2026-0031', createdAt: t(-3, 15), read: false, emailSent: true },
    { id: 'n3', accountId: 'a1', category: 'LAP', message: `Your LAP for “Workshop on Digital Records Management” was due ${lapDueDate(d(-11))}. Submit it now to clear the overdue flag.`, ref: 'r1', createdAt: t(-5, 8), read: false, emailSent: true },
    { id: 'n4', accountId: 'a1', category: 'Calendar', message: `New session posted: Advanced Spreadsheet Training (${d(18)}).`, ref: 'act1', createdAt: t(-7, 9), read: true, emailSent: false },
    { id: 'n5', accountId: 'a1', category: 'IDP', message: 'Your 2026 Individual Development Plan was approved by the OHRM L&D Unit. L&D applications are now unlocked.', ref: 'idp1', createdAt: t(-55, 11), read: true, emailSent: true },
    { id: 'n6', accountId: 'a3', category: 'IDP', message: 'Your 2026 IDP was returned with remarks. Revise and resubmit to unlock L&D applications.', ref: 'idp2', createdAt: t(-2, 14), read: false, emailSent: true },
    { id: 'n7', accountId: 'a4', category: 'IDP', message: 'Your 2026 IDP was submitted to the OHRM L&D Unit for review.', ref: 'idp3', createdAt: t(-1, 9), read: true, emailSent: true },
    { id: 'n8', accountId: 'a10', category: 'Approval', message: 'New registration: Pedro S. Penduko (EMP-2025-0011) is awaiting activation.', ref: 'a5', createdAt: t(-2, 10), read: false, emailSent: true },
    { id: 'n9', accountId: 'a2', category: 'Approval', message: 'Your COELDMS account was activated by OHRM. Welcome! Start by creating your 2026 IDP.', ref: null, createdAt: t(-20, 9), read: true, emailSent: true },
  ]

  return {
    version: 3,
    units, employees, accounts, idps, activities, applications, permits, records, notifications,
    counters: { app2026: 39, app2025: 18, permit2026: 25, idp: 5, employee: 11, account: 11, notif: 10, activity: 15, record: 4 },
    sync: { failed: false, lastSync: new Date().toISOString() },
  }
}
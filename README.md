# COELDMS — Competency-Based Employee Learning and Development Management System

Office of Human Resource Management (OHRM), **Mindanao State University at Naawan**
Capstone joint defense: **CCC181 Applications Development** + **ISY108 Requirements Engineering**

A frontend-only, SRS-aligned web portal that replaces scattered L&D spreadsheets with one guided
workspace: annual Individual Development Plans (IDP), five-stage L&D application approvals,
verifiable Authority to Attend permits, training records, certificate verification, and
Learning Action Plan (LAP) compliance.

- **UI source of truth:** the approved Figma design (`Capstone` file) — navy `#14245C` + seal gold
  `#F2B705`, Inter + Source Serif 4, real MSU Naawan seal.
- **No backend:** all data is synthetic (SRS NFR-013) and persisted in `localStorage`
  (`coeldms:data`, version 3). Business rules live in `src/lib/rules.js` and are unit-tested.

---

## Quick start (local)

```bash
npm ci          # or npm install
npm run dev     # http://localhost:5173
npm test        # 28 unit tests over the SRS business rules
npm run build   # production bundle in dist/
```

### Demo accounts (password for all: `Msu#2026`)

| Email | Role / scenario |
| --- | --- |
| maria.santos@msunaawan.edu.ph | Employee — approved IDP, active applications, **LAP overdue** |
| juan.delacruz@msunaawan.edu.ph | Employee — **no IDP** (applications locked) |
| ana.reyes@msunaawan.edu.ph | Employee — **returned IDP** (revise & resubmit) |
| lorna.bautista@msunaawan.edu.ph | Employee — IDP submitted, awaiting review |
| ricardo.lim@msunaawan.edu.ph | Office Head — Stage 2 endorsement |
| grace.fernandez@msunaawan.edu.ph | OHRM L&D Unit — IDP review, Stage 3, certificate verification |
| elena.cruz@msunaawan.edu.ph | OVCAA / OVCFA — Stage 4 review |
| alicia.ramos@msunaawan.edu.ph | Chancellor — Stage 5 final approval |
| admin.ohrm@msunaawan.edu.ph | Administrator — account activation & roles |
| pedro.penduko@msunaawan.edu.ph | Pending registration — sign-in denied until activated |

The sign-in page lists these under **“Demo accounts for the live defense”** (one click fills the form).
The flask icon in the top bar opens **demo scenario controls**: simulate a data-sync failure
(FR-008 states) or reset all data to the seeded SRS scenarios.

### Suggested live-demo route

1. **Maria** → dashboard states, My IDP, apply for a session from the Training Calendar,
   track `LD-2026-0038`, open the permit, upload a certificate, submit the overdue LAP.
2. **Ricardo → Grace → Elena → Alicia** → endorse/return the same application through Stages 2–5
   (returns require remarks; Grace also reviews IDPs and verifies certificates).
3. **Admin** → activate Pedro Penduko, assign roles, view department analytics.
4. **Juan** → locked applications until an IDP is approved (FR-008/FR-015 gating).

---

## Run with Docker

Requires Docker Desktop (or Docker Engine + compose plugin).

```bash
docker compose up --build      # builds the Vite bundle, serves via nginx
# open http://localhost:8080
docker compose down            # stop
```

Equivalent manual commands (Week 17 Template A):

```bash
docker build -t coeldms .
docker run -d -p 8080:80 --name coeldms coeldms
```

The image is multi-stage: `node:22-alpine` builds `dist/`, `nginx:1.27-alpine` serves it with
SPA fallback (`nginx.conf` → `try_files … /index.html`), so deep links like `/applications/app1`
work on refresh.

## Deployment

**Live production URL:** https://coeldms.vercel.app
**GitHub repository:** https://github.com/pronehacker99/coeldms

**Vercel (production URL for the defense):**

1. Push this repository to GitHub.
2. In Vercel: *New Project → Import* the repo. Framework preset **Vite**; build command
   `npm run build`; output directory `dist`. No environment variables or secrets are required.
3. `vercel.json` already contains the SPA rewrite (`/(.*) → /index.html`) so client-side routes
   resolve on direct load and refresh.
4. Every push to `main` redeploys automatically; the deployment URL goes in the defense submission.
   Pull requests receive a Vercel preview URL comment next to the CI check.

**CI/CD (GitHub Actions):** `.github/workflows/ci.yml` runs on push/PR to `main`:
checkout → Node 22 (npm cache) → `npm ci` → lint (`--if-present`) → `npm test` → `npm run build`.
A red CI blocks the merge; Vercel deploys only green builds.

---

## SRS traceability (ISY108 Table 4)

| FR | Requirement | Where implemented |
| --- | --- | --- |
| FR-001 | Authenticate user | `store.signIn`, `pages/Auth.jsx` (role home routing, inactive/pending denial) |
| FR-002 | End session | `store.signOut`, sidebar + Profile sign-out |
| FR-003 | Register employee account | `pages/Auth.jsx` SignUp, `rules.signUpErrors` (MSU domain, unique ID/email) |
| FR-004 | Activate account & assign roles | `pages/Admin.jsx`, `store.activateAccount/setRole` |
| FR-005 | Manage profile & password | `pages/Profile.jsx` (photo, mobile, password change, prefs) |
| FR-006 | Employee dashboard | `pages/Dashboard.jsx` (IDP, applications, upcoming, verified hours) |
| FR-007 | Search across records | Shell global search (`store.searchAll`, ⌘K) |
| FR-008 | Dashboard states | No-IDP / returned / submitted / draft / LAP-overdue banners; sync-failure pane never shows stale zeros |
| FR-009 | Create IDP draft | `pages/Idp.jsx` editor (≤5 competencies, 40 h cap) |
| FR-010 | Save & edit IDP draft | `store.saveIdp`, draft banner + continue |
| FR-011 | Submit IDP for review | `store.submitIdp` (justification required, `rules.idpErrors`) |
| FR-012 | View IDP detail | `pages/Idp.jsx` detail + printable IDP (`/print/idp/:id`) |
| FR-013 | Review IDP | `pages/Review.jsx` IDP tab (L&D Unit only, remarks on return) |
| FR-014 | Revise & resubmit IDP | Returned-IDP banner → editor → resubmit |
| FR-015 | Create L&D application | `pages/Apply.jsx` 5-step form; 10-working-day lead time (`rules.earliestStartDate`) |
| FR-016 | Save draft & attach documents | `store.saveAppDraft`, `rules.fileIssue` (PDF/JPG/PNG ≤5 MB) |
| FR-017 | Submit L&D application | `store.submitApplication` → `LD-YYYY-NNNN`, reserved-hour check |
| FR-018 | Review application stage | `pages/Review.jsx` + `store.decideApplication/canDecide` (5-stage route) |
| FR-019 | Track applications | `pages/Applications.jsx` + detail stage tracker |
| FR-020 | Revise & resubmit application | `store.reviseApplication` (response to remarks required) |
| FR-021 | Withdraw application | `store.withdrawApplication` (releases reserved hours) |
| FR-022 | Issue L&D permit | `store.decideApplication` final approval → `ATA-YYYY-NNNN` + authenticity code |
| FR-023 | View & save permit | `pages/Permit.jsx`, `/print/permit/:appId` (print/save PDF) |
| FR-024 | Training calendar | `pages/CalendarPage.jsx` (month grid, filters, session modal) |
| FR-025 | Export schedule | Calendar **Export CSV** (`rules.sessionsToCSV`) |
| FR-026 | View L&D records | `pages/Records.jsx` (status, year filter, compliance stats) |
| FR-027 | Upload certificate | Records upload → `store.uploadCertificate` |
| FR-028 | Verify certificate | Review certs tab → `store.verifyCertificate` (hours count only after verification) |
| FR-029 | Submit Learning Action Plan | Records LAP modal; due completion+5 days; OnTime/Overdue (`rules.lapCompliance`) |
| FR-030 | Download transcript | `/print/transcript` (verified records only, certifying officer) |
| FR-031 | Notifications | Shell bell popover + dashboard feed, mark read/all read, email-sent flags |
| FR-032 | Privacy notice & consent | SignUp consent gate + Data Privacy Notice modal (RA 10173) |

NFR highlights: responsive phone/tablet/desktop layouts; role-scoped data visibility;
audit entries append-only; synthetic data only; no secrets in the repo.

## Project structure

```
coeldms/
├── Dockerfile · nginx.conf · docker-compose.yml   # Week 17 dockerization
├── vercel.json · .github/workflows/ci.yml         # Week 18 deployment + CI
├── public/                  # favicon, MSU Naawan seal (from Figma)
└── src/
    ├── lib/rules.js         # pure SRS business rules (+ rules.test.js, 28 tests)
    ├── data/seed.js         # SRS-aligned synthetic scenarios
    ├── store/store.jsx      # auth, IDP, applications, approvals, records, notifications
    ├── components/          # ui.jsx primitives, Shell.jsx app frame
    ├── pages/               # Auth, Dashboard, Idp, Apply, Applications, Permit,
    │                        # CalendarPage, Records, Profile, Review, Admin, PrintDocs
    └── styles.css           # Figma-derived design system (navy/gold, Inter + Source Serif 4)
```

## Academic integrity note

All names, records, and figures are synthetic teaching data (SRS NFR-013). The privacy notice
text is a prototype placeholder pending institution-supplied wording.
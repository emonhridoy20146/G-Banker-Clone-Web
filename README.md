# MicroFin Banker — Web

Next.js + TypeScript frontend of **MicroFin Banker** (placeholder product name), a micro-finance management
system for NGOs / MFIs: branches, samities, members, loans, savings, accounts, day/month/year processing and
reports. This is a standalone project. The backend is a separate project, `g-banker-clone-api`
(Node.js + PostgreSQL); the two share only the REST contract in [docs/api-contract/](docs/api-contract/README.md).

Screens, fields, labels and workflow follow the reference screenshots. The product name, logo and branding are
our own and come from the API (`GET /auth/me → organization`).

## Requirements

* Node.js 20.9 or newer (developed on Node 22)
* The API running somewhere, or the bundled mock API for a first look

## Getting started

```bash
npm install
cp .env.example .env.local      # set NEXT_PUBLIC_API_URL to the API's address
npm run dev                     # http://localhost:3000
```

| Variable | Default | Meaning |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Base URL of the API, without `/api/v1` |
| `NEXT_PUBLIC_APP_NAME` | `MicroFin Banker` | Name shown on the login page and in the browser tab |

### With the real backend

Run the API from the `G-Banker-Clone-API` repository (its README has the details):

```bash
cp .env.example .env            # set DATABASE_URL and SEED_ADMIN_PASSWORD
npm install
npm run db:migrate
npm run db:seed -- --demo       # demo offices, products, a samity, chart of accounts
npm run dev                     # http://localhost:4000
```

Then start this app with `npm run dev` and sign in as `admin` with the password you set in
`SEED_ADMIN_PASSWORD`. Choose office `0001 - Main Branch`, run **Process › Start Work Process** to open the day,
and the transaction screens are ready.

### Without the backend: mock API

```bash
npm run mock                    # terminal 1: demo API on http://localhost:4000
npm run dev                     # terminal 2
```

Sign in with user name `0001`, password `demo1234`. The mock (`mock/server.mjs`) keeps a little demo data in
memory, treats every resource as a generic list and forgets everything on restart. It exists only so the screens
can be opened and reviewed before the real API is ready; it has no business rules.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run mock` | Mock API (see above) |
| `npm test` | Unit tests (Vitest): form engine, page registry, money/date helpers, voucher and SMS rules |
| `npm run e2e` | Browser tests (Playwright) against the mock API and a production build; run `npm run build` first |

### Deployment

The web app and the API are deployed separately; the browser calls the API on its own domain.
Set `NEXT_PUBLIC_API_URL` at **build** time (it is compiled into the browser bundle), run `npm run build`
(it produces a self-contained server in `.next/standalone`), then `npm start`. The API must list this site's
URL in `CORS_ORIGINS`.

- VPS with Node, PM2, Nginx and HTTPS: **[docs/deploy/vps.md](docs/deploy/vps.md)** (`ecosystem.config.cjs` is the PM2 file)
- Docker: `docker build --build-arg NEXT_PUBLIC_API_URL=https://api.example.com -t microfin-web .`

### Several NGOs on one installation

Each organisation has its own offices, members, accounts, users and settings. The platform administrator
(the first organisation's admin) opens **user menu › Organizations (all NGOs)** (`/platform/organizations`)
to create an organisation with its head office and first admin, edit or deactivate it, and reset its admin
password. On the login page, **Sign in with an organization code** shows the code field; the code is remembered
on that browser. When a user name exists in more than one organisation the API asks for the code.

## How the project is organised

```
docs/api-contract/        Copy of the analysis and the API contract (source of truth: the API project)
mock/server.mjs           Mock API for development
src/app/                  Next.js routes
  login/, select-office/, error/
  (app)/layout.tsx        Signed-in shell: top bar, left menu, footer
  (app)/page.tsx          Home (dashboard)
  (app)/[...path]/        Every other page, resolved from the page registry
src/config/
  types.ts                Page, field and column definition types
  helpers.ts              Short builders (f.text, f.select, c, officeField …)
  registry.ts             List of all pages + URL → page resolution
  modules/*.ts            One file per menu: the screens of that module as data
src/components/
  shell/                  TopBar, Sidebar, AppShell
  ui/                     DataGrid + Pager, Field inputs, Autocomplete, DateInput, Modal, PageFrame
  crud/                   Generic list page and create/edit form driven by a page definition
  report/                 Report parameter form + printable report view
  process/                Process page (Process button + result)
  dashboard/              Home dashboard and charts
  pages/                  Hand-written screens that do not fit the generic list/form
src/lib/                  api client, session/auth, formatting, option loading, data hooks
```

### The idea: screens are data

Most screens of the reference are one of four kinds, so they are described once as data and rendered by a
generic component:

| Kind | Definition | Rendered by |
|---|---|---|
| List + create/edit form | `kind: "crud"` in `src/config/modules/*.ts` | `CrudListPage`, `CrudFormPage` |
| Process page | `kind: "process"` | `ProcessPage` |
| Report | Report definition from `GET /reports` (fallback: `docs/api-contract/catalog/reports.json`) | `ReportPage` |
| Anything else | `kind: "custom"` with a component from `src/components/pages/` | that component |

Adding a list/form screen is a definition like this (labels exactly as in the reference, keys from the contract):

```ts
{
  kind: "crud",
  route: "/setup/investors",          // list; the form is /setup/investors/new and /{id}/edit
  api: "investors",                   // REST resource under /api/v1
  crumbs: ["Investor", "Index"],
  list: { title: "Investor List", columns: [c("code", "Investor Code"), c("name", "Investor Name")] },
  form: { title: "Investor Create", sections: [{ fields: [f.text("code", "Investor Code", { required: true }), f.text("name", "Investor")] }] },
}
```

A route that is in the menu catalog but has no definition yet shows a "This page is not built yet" notice
instead of a 404, so the whole menu can be clicked through at any time.

### Conventions

* **Session**: access and refresh tokens are kept in `localStorage`; an expired access token is refreshed once
  and the request retried; a lost session returns to `/login`.
* **Menu and permissions**: the left menu is `GET /auth/menu`. A page granted `readonly` hides Add New, Edit,
  Delete and Save.
* **Business date**: transaction screens never send a date; date fields default to the office's transaction
  date from `GET /auth/me`. Dates are shown as `17-Dec-2026`.
* **Selects** load from the contract's lookup paths (`offices`, `lookups/gender`, `centers?officeId=`);
  dependent selects (Office → Samity, Country → Division → District …) clear and reload when the parent changes.
* **Money** is kept as strings end to end and only converted for display and totals.
* **Styling**: one hand-written stylesheet (`src/app/globals.css`) that reproduces the reference's look. No UI
  library, no chart library (the dashboard charts are small SVG components), so there is nothing to keep upgraded.

## Progress

Legend: `[x]` built, `[ ]` to do. "Built" means the screen is implemented against the contract and checked
against the mock API; it still needs a pass against the real API once the backend is up.

### Foundation
- [x] Project setup: Next.js 16, TypeScript, ESLint, env config
- [x] API client: tokens, refresh, errors, uploads, downloads
- [x] Login, Select Office, error page
- [x] Shell: top bar with office / transaction date dropdown, accordion menu from the API, breadcrumb, footer
- [x] Generic list page: Filter By row, typed filters, sortable grid, pager, Edit / Delete, report buttons
- [x] Generic create/edit form: sections, dependent selects, autocomplete, date picker, validation, server field errors
- [x] Report engine: parameter form for all 177 catalog reports, View / Export / variants, printable view, Print and PDF
- [x] Process page engine
- [x] Mock API for development
- [x] Unit tests for the engines and helpers (`tests/`)
- [x] Checked against the real backend with demo seed data: all 156 screens load with no failed calls; day start,
      member create and approval, savings opening, loan proposal / approval / disbursement, loan and savings sheets,
      voucher entry and the day-end chain work through the UI; all 165 report pages run
- [x] Browser tests (Playwright, `e2e/`) against the mock API, run in GitHub Actions with lint, types, unit tests and build
- [x] Multi-tenant: organisation code at login, platform Organizations screen
- [x] Deployment: standalone build, Dockerfile, PM2 file, VPS guide with Nginx and HTTPS
- [ ] Browser tests against a seeded real backend in CI
- [ ] Catalog-only pages without a screenshot or contract: Present Loan/Savings Details, Loan Collections SMS,
      Daily Loan/Saving Collections, Saving Summary Correction List, Grid View (they show "not built yet")

### Home
- [x] Dashboard: four status cards, year-wise bar chart, ratio pie chart, two classification tables

### Setup
- [x] Products, Investors, Purposes, Holiday(All Branch)
- [x] Designation, Approve Ceilling, Product Mapping (catalog-only pages, plain list + form)
- [x] Account Mapping (two-list assign screen)
- [x] Application Settings (key / value editor), Holidays per branch
- [ ] Schedulers, FamilyGrace, Time Setup (no screenshot or contract yet; they show "not built yet")

### Offices
- [x] Offices, Samitys, Samitys(Branch), Employees, Working Log Info

### Members
- [x] Member Groups, Member PassBook Stock, Member Categories, MemberPassbook, MemberPassbookAdmin
- [x] Members: list, create/edit with photo and thumb upload / camera capture (100 KB limit)
- [x] Member Approvals (editable fees), Member Details (five "New" panels), Only Members Info
- [x] Member Details: the four legacy panels (Family/Home/Land/Asset Information), collapsed as in the reference

### Opening Entries
- [x] Savings Account Opening (with nominee rows, allocation must total 100 %, PostToLedger), Savings Installment Update
- [x] CUM Mis, CUM Ais
- [x] MRA Entry: Welfare Activities, Remittance Activities, Training Summary, MFI Info

### Transactions
- [x] Disbursements: Loan Proposal (live loan calculation, employment table), Loan Approvals Elegible,
      Loan Disbursements, Partial Disbursements
- [x] Collections: Loan Collections, Loan And Saving Collections, Special Loan Collections, Special Loan
      Collections(Rebate), Savings Collections, Monthly Savings Collections, Special Savings Collections,
      Miscellaneous Entry
- [x] Corrections & Others: all 15 screens (loan / savings / disburse / summary corrections, member transfer
      for the selected office, write-offs, account close, immature LTS, expire info, interest update,
      accounting corrections, member correction)
- [ ] Check the collection sheets against real backend data (totals, append mode)

### Transfers
- [x] Member Transfer, Employee Transfer, Disbursement Transfer, MemberCategory Transfer

### Reports
- [x] All report pages open with their parameter form (Ledger, General, Daily, Weekly, Monthly, MIS(Con), MRA, PKSF)
- [ ] Review each report's printed layout as the backend implements it

### Accounts
- [x] Chart Of Accounts, Voucher Entries (line editor, Save only when debit = credit), Reconcile Entries, Budget, BatchPosting, Note Entries,
      Budget Particular, Target Achievement
- [x] Account Reports: all 24 parameter forms (through the report engine)

### Process
- [x] Post To Ledger, Start Work Process, Add Half Yearly Saving Interest, Voucher Collections, Complete Work
      Process, LLP Voucher Process (with Preview), Monthly Process, Year Closing, Half Yearly Saving Interest,
      Pre Year Closing
- [x] Manage Day Initial

### Security
- [x] Organization Wise Page Permission, Security Permission, User List, Employee Office Mapping,
      Change Password, Audit Trail, SMS Config, SMS Loig, PNM Loig

### Help, Audit Log, SMS
- [x] Help pages (links come from the `help.links` application setting)
- [x] Audit Log: five correction logs
- [x] Send SMS, Send SMS(Bulk), SMS Report, Sent Log SMS Summary
- [x] SMS Billing (monthly bills from the sent log; rate from the `sms.rate` setting)

## Decisions and open points

Decided without asking so work was not blocked; all are easy to change.

| Topic | Decision |
|---|---|
| Product name and logo | Placeholder "MicroFin Banker" with a letter mark until the organisation uploads a logo |
| Routing | One catch-all route plus a page registry instead of one folder per page: about 300 pages share four layouts |
| UI library | None; hand-written CSS that matches the reference |
| Token storage | `localStorage` (API and web are on different origins). Can move to http-only cookies if both are served from one domain |
| Grid row keys | Related rows are read from embedded objects (`office.code`, `center.name`, `member.code`) as the contract's §1.2 describes |

Agreed with the backend work (beyond the written contract):

* `GET /auth/offices` returns the offices mapped to the signed-in user (used by Select Office).
* Request and response keys are the jsonKeys of `02-page-inventory.md`; related rows are embedded as
  `{ id, code, name }` objects named after the id key (`centerId` → `center`).
* Member addresses are nested objects `presentAddress` / `permanentAddress`; images go to
  `PUT /members/{id}/photo|thumb|signature` and come back as `photoUrl`, `thumbUrl`, `signatureUrl`.
* Shapes the transaction screens assume (sent to the backend work for confirmation):
  `GET /members/{id}/summary` → `{ member, loans: [...], savingsAccounts: [...] }` with loan figures
  (`principalBalance`, `scBalance`, `dueLoan`, `dueSc`, `loanInstallment`, `scInstallment` …) and
  savings figures (`accountNo`, `balance`, `savingsInstallment`); `GET /savings-accounts/next-no` →
  `{ accountNo }`; collection sheets take `append=true`; special loan rebates post `kind: "rebate"`.
* Audit Log rows keep the changed values in `before` / `after` (`before.memberCode`, `after.debit` …); the
  inner key names on the five log screens are the frontend's guess and are listed in `src/config/modules/admin.ts`.
* Resolved with the backend after the first real run: upazilas are seeded, pending members carry their category's
  fees, `members/{id}/summary` loans carry `fine` / `installmentNo` / `dueLoan` / `dueSc`, and Today's Collections
  lists sheet entries too (`source: "sheet"`, `editable: false`; those rows show "Sheet" instead of Delete).
  Collection rows may be flat (`memberCode`) or embedded (`member.code`); both are read.
* Help links live in the `help.links` setting: `{ manual, reportToolsManual, reportTools, memberPortal, mobileApp }`.
* Lookup types use hyphens (`ident-type`, `marital-status`, `collection-type` with codes `R`/`S` …).

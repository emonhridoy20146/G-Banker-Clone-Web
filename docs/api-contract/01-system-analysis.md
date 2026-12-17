# 01 · System Analysis and Design

> Source: 207 screenshots of the reference micro-banking application (captured 17 Dec 2026).
> This document describes **what the system does**. Screens, fields and labels follow the
> reference exactly; the product name, logo and branding are our own.
>
> Related documents: [02 Page inventory](02-page-inventory.md) · [03 Data model](03-data-model.md) ·
> [04 API contract](04-api-contract.md) · [05 Reports catalog](05-reports-catalog.md)

## 1. What the product is

A web-based **micro-finance (micro-credit) management system** for NGOs / MFIs / co-operative
societies in Bangladesh. One organisation runs many **branch offices**. Each branch manages
**samities** (centers) of **members**, gives them **loans**, collects **loan instalments** and
**savings**, and keeps full **double-entry accounts**. Head office consolidates all branches and
produces regulatory reports for **MRA** (Microcredit Regulatory Authority) and **PKSF** (POMIS reports).

### 1.1 Working defaults (open questions decided so work is not blocked)

| Question | Default chosen | How to change later |
|---|---|---|
| Product name | Placeholder **"MicroFin Banker"** (`APP_NAME` env / `organizations.app_title`) | Change one env value and the logo file |
| One NGO or many (SaaS) | **Tenant-ready single install**: every business table carries `org_id`; one organisation is seeded. | Add more rows in `organizations`; no schema change |
| Language | UI labels in English exactly as the reference; Bangla labels kept where the reference uses Bangla (Member Details); every master record has an optional `name_bn` ("Unicode") field | — |
| Currency | BDT, 2 decimals, stored as `numeric(18,2)` | — |
| SMS gateway | Provider-agnostic adapter (Account SID / Auth Token / Phone No as in the reference). Sending is stubbed (logged) until a provider is configured | Implement `SmsProvider` |
| Reports | Only the report **names** were supplied. Each report gets a catalog entry, a parameter form and a generic JSON/CSV endpoint; the layouts seen in screenshots (Product List, Disbursement Register, Daily Loan Collection, Daily Savings Collection) are implemented first | Add report definitions one by one |

## 2. Actors and roles

Roles are data, not code. Seeded roles (seen in the reference user list):

| Role | Typical user | Scope |
|---|---|---|
| **Super Admin** | Vendor / system owner | Everything, all offices, organisation-wise page permission |
| **Administrator** | Head-office admin | Everything inside the organisation |
| **Manager** | Branch / Area manager | Own office(s): approvals, processes, reports |
| **Accountant** | Branch accountant | Accounts, vouchers, account reports, day processes |
| **FO** (Field Officer / Organizer) | Collects in the field | Own samities: members, proposals, collections |

Permission model (three layers, exactly as the Security menu works):

1. **Organization Wise Page Permission** – which pages of the master catalog the organisation has at all (checkbox per page, grouped by menu).
2. **Security Permission (Role Permission Setup)** – per role, per page: *selected* yes/no and **Security Level** (`Readonly` or `Full`). Pages have a **Depth** (2 = item directly under a top menu, 3 = item under a sub-menu).
3. **Employee Office Mapping** – which offices a user (employee code) may work in. A user works in one *current office* at a time ("Select Office").

A login user is always tied to an **employee**; the user name is the employee code (e.g. `0001`).

## 3. Organisation structure

```
Organisation
└─ Office level 1  Head / Consolidation   (code 100000)
   └─ Office level 2  Zone                (code 01)
      └─ Office level 3  Area             (code 101)
         └─ Office level 4  Branch        (code 0001, 0002 … ; 99999 = Head Office branch)
            └─ Samity (Center)            (code 0001 … per branch)
               └─ Group (optional)
                  └─ Member               (code = office code + running serial, e.g. 000100001564)
```

* Report filter rows "Head Office / Zone Office / Area Office / Office" walk this tree.
* Every samity has one responsible **Employee** (field officer), a **collection day**, a collection type (Regular…), a type (Female/Male) and an address chosen from the geo tree **Country → Division → District → Upazila → Union → Village**.

## 4. Modules

| # | Menu | Purpose | Main entities |
|---|---|---|---|
| 0 | Home | Dashboard of the current office | aggregates |
| 1 | Setup | Master data | Product, Investor, Purpose, Account Mapping, Holiday (+ catalog-only: Application Settings, Schedulers, FamilyGrace, Time Setup, Approve Ceiling, Product Mapping, Designation) |
| 2 | Offices | Structure and staff | Office, Samity, Employee, Working Area Log |
| 3 | Members | Member life-cycle | Group, Member Category, Passbook Stock, Passbook Register, Member, Member Approval, Member Details |
| 4 | Opening Entries | Migration / opening balances and MRA inputs | Savings Account Opening, Savings Installment Update, CUM MIS, CUM AIS, MRA entries |
| 5 | Transactions | Daily business | Loan Proposal → Approval → Disbursement, Collections, Corrections & Others |
| 6 | Transfers | Moving things | Member, Employee, Disbursement, Member Category transfer |
| 7 | Reports | ~150 operational and regulatory reports | report catalog |
| 8 | Accounts | General ledger | Chart of Accounts, Voucher, Reconcile, Budget, Batch Posting, Notes, Targets + 24 account reports |
| 9 | Process | Period processing | Day start, day end, post to ledger, auto vouchers, month / half-year / year closing |
| 10 | Security | Users and permissions | User, Role, Permission, Employee-Office map, Audit Trail, SMS config/log, payment log |
| 11 | Help | Manuals and downloads | static links |
| 12 | Audit Log | Before/after logs of corrections | 5 correction logs |
| 13 | SMS | Messaging | Send SMS, Bulk SMS, SMS report |

## 5. Core workflows

### 5.1 The business day (the most important rule)

Each branch has a **Transaction Date** (business date), shown in the user menu together with
"Day" and "Last Day End".

```
Start Work Process (Day Initial: office + business date)
   → transactions of that date (members, proposals, disbursements, collections, vouchers …)
   → Voucher Collections (auto vouchers from the day's loan/savings transactions)
   → Post To Ledger (transactions and vouchers become posted / immutable)
   → Complete Work Process (Day End)  → next Start Work Process
```

Rules:
* No financial transaction can be saved for an office without an open business day; the transaction date is always the open business date (not the wall clock).
* Start Work Process refuses holidays (office holiday or "all branch" holiday) and weekly off days, and refuses if the previous day is not ended.
* **Manage Day Initial** lists offices initialised for a date and lets an admin delete (undo) a day start that has no transactions.
* After Day End the date is closed; changes need the **Corrections** screens, each of which writes an **Audit Log** row with old and new values.
* **Monthly Process** closes a month (savings interest provision, overdue ageing snapshot, MIS figures). **LLP Voucher Process** creates the loan-loss-provision voucher (with Preview). **Half Yearly Saving Interest** credits savings interest. **Year Closing** closes income/expenditure into the fund account and opens the new year.

### 5.2 Member life-cycle

1. **Member Create** – samity, category, names (English as per ID + Unicode), parents, marital status, present/permanent address, NID / smart card / other identity, birth date (age is calculated), gender, home type, education, family size, contacts, occupation, wealth, member type, TIN, mobile-financial-service usage, **member image** and **thumb/signature image** (max 100 KB each; file upload or camera capture). Admission date = business date.
2. Member starts as **pending**. **Member Approvals** lists pending members with their Admission, Passbook and Loan-form fees (from the category); *Approve* activates the member and books the fees.
3. **Member Passbook** – a passbook number from a **passbook stock lot** is issued to the member.
4. **Member Details** – socio-economic survey (family members, house, land, assets, water/latrine).
5. **Savings Account Opening** – product, instalment, nominee list (allocation must total 100 %).
6. Exit: **Close Accounts** (savings), member drop-out (release date), **Expire Info** on death of member/guarantor.

### 5.3 Loan life-cycle

```
Loan Proposal ──► Loan Approvals Eligible ──► Loan Disbursements ──► Collections ──► Paid off
   (FO)              (Manager: Approve)        (cash / bank cheque)      │
                                         └► Partial Disbursements        ├► Special collection / Rebate / Transfer
                                                                         └► Write-off declaration → write-off collection
```

* **Proposal**: member, frequency mode, main product → sub-main product → product, investor (fund), loan term (cycle number, automatic), purpose, disbursement type (*Once at a time* or partial), applied amount, co-applicant, passbook no., transaction type (Cash/Bank; bank needs Bank name, Branch, Cheque no.), employment generated (self/wage × full/part time × male/female). Loan and service-charge instalments are calculated from the product.
* **Approval**: manager sees proposals with a *Member Loan Detail* popup and approves (approved amount, approve date) within his approval ceiling.
* **Disbursement**: approved loans of the day are disbursed; the repayment schedule is generated; insurance amount is deducted if the product has an insurance item; status, cheque data, instalment start date are stored; a disbursement SMS can be sent; a disbursement voucher is generated by the auto-voucher process.
* **Schedule calculation** (from the product): number of instalments = `duration`; loan instalment = `principal × loanInstallmentFactor`; service-charge instalment = `principal × scInstallmentFactor`, rounded to whole taka; the last instalment absorbs rounding. Method `F` = flat, `D` = declining (interest on outstanding balance per period). Payment frequency `D` daily, `W` weekly, `M` monthly; holidays shift the due date to the next working day; grace period delays the first instalment.
  *Assumption to confirm with the owner: total flat service charge = sum of the SC instalments above.*
* **Collections**
  * *Loan Collections* / *Savings Collections*: samity-wise editable sheet of today's recoverable rows, save all at once ("50 %" button fills half).
  * *Loan And Saving Collections*: one member at a time, all his loans and savings in one voucher-like entry.
  * *Special Loan Collections*: pay any amount (advance / full payoff) on one loan, cash or bank.
  * *Special Loan Collections (Rebate)*: early settlement with service-charge **rebate**, or **transfer** from savings.
  * *Special Savings Collections*: deposit, **withdrawal**, penalty on one savings account.
  * *Monthly Savings Collections*: DPS-type monthly scheme sheet.
  * *Miscellaneous Entry*: other receipts per member/product (fees, fines).
* Payment allocation: service charge due first, then principal (configurable); overpayment becomes advance.
* **Overdue classification** (dashboard and POMIS-3): Regular, 1–30, 31–60, 61–90, 91–180, 181–365 days, more than one year / duration over.

### 5.4 Savings

Products: General Savings, Share-holder Savings, Monthly Saving Scheme, Daily Saving Scheme, Double Benefit, Monthly Benefit. One member can have several accounts of the same product (**No. of Account**). Balance = deposits − withdrawals + interest − penalty. Interest: monthly provision, credited half-yearly (process). **Immature LTS** closes a long-term scheme early with a reduced interest (Calc Interest → Approve Interest → Member Refund).

### 5.5 Accounts

* **Chart of Accounts**: 5 levels; code, head, parent, nature, *Is Transaction* (leaf), module, office level, category, note (for notes to the balance sheet).
* **Account Mapping**: which transaction-level accounts each office may use.
* **Voucher Entry**: header (business date, transaction type Cash/Bank/Journal, bank account, description, reference) + lines (account, debit or credit); total debit must equal total credit; voucher no. = running number per office per year (`472-2026`). **Auto vouchers** are produced from loan/savings transactions through product → account mapping.
* **Reconcile Entries**: inter-office vouchers are *sent* to a zone/office and *received* there.
* **Budget** (financial / program), **Budget Particular**, **Target Achievement**, **Batch Posting** (bulk voucher lines file), **Note Entries**.
* Account reports: Vouchers, Ledger, Cash Book, Cash at Bank, Clean Cash, Trial Balance (3 variants), Receive-Payment (3), Income-Expenditure (2), Balance Sheet (2), Budget, Weekly Cash Flow, Statement of Affairs (2), Product Interest, Reconcile, Target & Achievement.

### 5.6 Corrections and audit

Every correction screen works as **Transfer From → Transfer To** (wrong member/product/term/date → right one) and stores a before/after row that the **Audit Log** menu shows: Accounts Log, Member Correction Log, Disbursement Correction Log, Loan Instalment Correction Log, Savings Instalment Correction Log. **Audit Trail** (Security) logs every request: date, IP, user, page, action, request type, URL, office.

## 6. Non-functional requirements

* **Two separate projects**: this API (Node.js + TypeScript) and the Web app (Next.js + TypeScript). They share only the REST contract in `04-api-contract.md`.
* **Database**: PostgreSQL (Neon or any hosted Postgres). All money `numeric(18,2)`, all dates `date`, timestamps `timestamptz`.
* **Files**: member photo, thumb/signature, organisation logo are uploaded to object storage (S3-compatible; local-disk driver for development). The database stores only the file reference (`files` table: key, url, mime, size).
* **Security**: password hashing (bcrypt), JWT access + refresh tokens, per-request permission check (page + level), office scoping on every query, audit trail middleware, rate limit on login, input validation on every endpoint.
* **Integrity**: financial writes run in one DB transaction; posted data is immutable; unique constraints on business codes per organisation/office.
* **Performance**: server-side paging/sorting/filtering on all lists (reference grids: 10/20/25/500 rows), indexes on office/samity/member/date.

## 7. UI conventions the frontend must reproduce

* Layout: top bar (logo, "Organisation name: Office: code - name", user dropdown showing *Transaction Date | Day | Last Day End | Office* and Logout), left accordion menu, breadcrumb `Home / Module / Page`, page title with action button(s) on the right (`Add New`, `Save`, `Back to List`).
* List page: optional filter row (`Filter By` select + text + `Search`), blue-header sortable grid, `Edit` / `Delete` icon columns, pager `<< < 1 2 > >>`, `Go to page`, `Row count`, `Showing 1-10 of N`, "No data available!" when empty.
* Create/Edit page: labelled inputs in 1–3 columns, required mark `*`, read-only calculated fields greyed, `Save` (or `Create`) button, `Back to List` link.
* Member pickers are type-ahead autocompletes (code or name); Office → Samity → Member selects cascade.
* Report pages: parameter form + `View` (opens printable PDF-style page with organisation header, title, date, page number, signature lines *Accountant* / *Organizer*), some with `Export`.
* Dates display as `17-Dec-2026`.

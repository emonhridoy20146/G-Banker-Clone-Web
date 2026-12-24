# 04 · API Contract

The contract the Web project builds against. Field names of every request/response body are the `jsonKey`s
listed per screen in [02-page-inventory.md](02-page-inventory.md) (camelCase of the columns in
[03-data-model.md](03-data-model.md)). An OpenAPI file generated from the Zod schemas is planned (see the
README backlog); until then this document and the Zod schemas in `src/modules` are the reference.

## 1. Conventions

| Topic | Rule |
|---|---|
| Base URL | `{API_URL}/api/v1` |
| Format | JSON, UTF-8, camelCase keys. `Content-Type: application/json` (file upload: `multipart/form-data`). |
| Auth | `Authorization: Bearer <accessToken>` on every call except `POST /auth/login`, `POST /auth/refresh`, `GET /health`. |
| Current office | The access token carries `officeId` (chosen at login / select office). Office-scoped resources are filtered to it automatically; users of upper-level offices may pass `?officeId=` for a child office. |
| Dates | `YYYY-MM-DD`. Timestamps ISO-8601 UTC. Times `HH:mm`. |
| Money / rates | Strings with fixed decimals (`"1500.00"`, `"15.0000"`) in responses; numbers or strings accepted in requests. |
| Ids | JSON numbers. |
| Nulls | Missing optional values are `null`, never omitted. |

### 1.1 List endpoints

`GET /{resource}?page=1&pageSize=10&sort=code&order=asc&filterBy=name&q=text&…`

* `page` (1-based), `pageSize` (default 10, max 500), `sort` (a jsonKey of the resource), `order` (`asc|desc`).
* `filterBy` + `q` implement the reference's "Filter By [View All] + text" row: with `filterBy` empty the text
  is searched in all searchable columns. Extra typed filters are listed per resource (`dateFrom`, `dateTo`,
  `centerId`, `status` …).
* `all=true` returns every row without paging (only on small master resources; used by selects).

```json
{ "data": [ { "id": 1, "code": "01.01", "name": "…" } ], "meta": { "page": 1, "pageSize": 10, "total": 19 } }
```

### 1.2 Single-row endpoints

`GET /{resource}/{id}` → `{ "data": { … } }` · `POST /{resource}` → `201 { "data": { … } }` ·
`PUT /{resource}/{id}` (full update) → `{ "data": { … } }` · `DELETE /{resource}/{id}` → `204`.
Related rows are embedded as small objects where the grids need them, e.g. a member carries
`"center": { "id": 3, "code": "0017", "name": "…" }` next to `centerId`.

### 1.3 Errors

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Validation failed",
             "details": [ { "path": "birthDate", "message": "Required" } ] } }
```

| HTTP | code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Body/query failed validation; `details[]` has one entry per field (`path` = jsonKey). |
| 401 | `UNAUTHENTICATED` / `TOKEN_EXPIRED` | No/invalid token; expired access token (call refresh). |
| 403 | `FORBIDDEN` | No permission for the page, read-only level on a write, or office not mapped to the user. |
| 404 | `NOT_FOUND` | Row does not exist in this organisation/office. |
| 409 | `CONFLICT` / `DUPLICATE` / `IN_USE` | Unique code exists; row is referenced and cannot be deleted. |
| 422 | `BUSINESS_RULE` | A rule failed; `message` is user-readable. Sub-codes in `details[0].rule`: `DAY_NOT_OPEN`, `DAY_ALREADY_OPEN`, `HOLIDAY`, `PREVIOUS_DAY_OPEN`, `LEDGER_NOT_POSTED`, `VOUCHERS_NOT_GENERATED`, `PERIOD_CLOSED`, `LIMIT_EXCEEDED`, `OPEN_LOAN_EXISTS`, `INSUFFICIENT_BALANCE`, `VOUCHER_NOT_BALANCED`, `ALREADY_POSTED`, `APPROVAL_CEILING`, `NOMINEE_ALLOCATION`, `INVALID_STATE`, `MAPPING_MISSING`. |
| 429 | `RATE_LIMITED` | Too many login attempts. |
| 501 | `NOT_IMPLEMENTED` | A catalogued report that is not built yet. |
| 500 | `INTERNAL` | Unexpected; the UI shows the reference's "Something went wrong!" page. |

## 2. Auth and session

| Method & path | Body → Response |
|---|---|
| `POST /auth/login` | `{ orgCode?, username, password, officeId? }` → `{ data: { accessToken, refreshToken, expiresIn, user (with `isPlatformAdmin`), organization { id, code, name }, offices[], needsOfficeSelection } }`. Without `orgCode`, a user name used in several organisations signs in to the one whose password fits; if it fits more than one: 422 rule `ORG_REQUIRED`. An unknown or inactive organisation: 401. With several mapped offices and no `officeId`, `needsOfficeSelection` is `true` and the token only allows `POST /auth/select-office`. |
| `POST /auth/select-office` | `{ officeId }` → new token pair bound to that office. |
| `GET /auth/offices` | → `{ data: [ { id, code, name, level } ] }` — offices the user may select (works with a selection-only token). |
| `POST /auth/refresh` | `{ refreshToken }` → new token pair (rotation; the old refresh token is revoked). |
| `POST /auth/logout` | `{ refreshToken }` → `204`. |
| `GET /auth/me` | → `{ data: { user: { id, username, fullName, email, role: { id, name } }, organization: { id, name, appTitle, logoUrl, copyright }, office: { id, code, name, level }, businessDay: { transactionDate, weekday, lastDayEnd, status } } }` — everything the top bar shows. `businessDay.status` is `open`, `closed` or `not_started`. |
| `GET /auth/menu` | → `{ data: [ { key, name, route, level, children: [...] } ] }` — the sidebar tree, already filtered by organisation pages and role permissions. `level` is `readonly` or `full`; a `readonly` page hides `Add New`, `Edit`, `Delete`, `Save`. |
| `POST /auth/change-password` | `{ currentPassword, newPassword, confirmPassword }` → `204`. |

Access token lifetime 15 minutes, refresh token 7 days (configurable).

## 3. Resources

`CRUD` = the five standard endpoints of §1.1–1.2. `L` = list only, `LC` = list + create, `LCD` = list, create,
delete, and so on. The **page key** column is the permission that guards the resource (§7): any level may read,
`full` is needed to write. Path prefix `/api/v1` is omitted.

### 3.1 Setup

| Resource | Endpoints | Page key | Notes |
|---|---|---|---|
| `products` | CRUD | `setup.products` | filters `productType`; `GET products?all=true&productType=loan` for selects. |
| `investors` | CRUD | `setup.investors` | |
| `purposes` | CRUD | `setup.purposes` | |
| `holidays` | CRUD | `setup.holiday-all-branch` | `officeId` null = all branches. |
| `office-account-map` | `GET ?officeId=&firstLevelId=&secondLevelId=&thirdLevelId=` → `{ data: { available[], assigned[] } }`; `POST` `{ officeId, accountIds[] }` (Add >>); `DELETE` `{ officeId, accountIds[] }` (<< Remove) | `setup.account-mapping` | |
| `designations` | CRUD | `setup.designation` | |
| `approval-ceilings` | CRUD | `setup.approve-ceilling` | |
| `product-account-map` | CRUD | `setup.product-mapping` | |
| `settings` | `GET settings` → `{ data: [ { key, value, description } ] }`, `PUT settings/{key}` `{ value }` → `{ data: { key, value } }` | `setup.application-settings` | Keys: `holiday.weekly` (day numbers, 0 = Sunday, seed `[5]`), `loan.allow_dual`, `help.links` (`manual`, `reportTools`, `reportToolsManual`, `memberPortal`, `mobileApp`). |

### 3.2 Offices

| Resource | Endpoints | Page key | Notes |
|---|---|---|---|
| `offices` | CRUD | `offices.offices` | `GET offices/tree`; filters `level`, `parentId`. Create takes `parentId`; level and ancestor path are derived. |
| `centers` | CRUD (no delete in the reference; delete allowed only when the samity has no members) | `offices.samitys` | filters `employeeId`, `collectionDay`, `status`; `scope=admin` adds `category`. `GET centers/next-code` → `{ data: { code } }`. |
| `employees` | CRUD | `offices.employees` | filter `q` on code. |
| `working-area-logs` | CRUD | `offices.working-log-info` | |

### 3.3 Members

| Resource | Endpoints | Page key | Notes |
|---|---|---|---|
| `groups` | CRUD | `members.member-groups` | |
| `passbook-stocks` | CRUD | `members.member-passbook-stock` | |
| `member-categories` | CRUD | `members.member-categories` | |
| `passbook-registers` | CRUD | `members.memberpassbook` | filters `dateFrom`, `dateTo`. |
| `members` | CRUD | `members.members` | filters `dateFrom`, `dateTo` (joining date), `type`, `status`, `centerId`; `view=basic` for Only Members Info. New members are created with status `pending`; while pending, `admissionFee`, `passbookFee` and `loanFormFee` carry the fees of the member's category (what the approval screen proposes). |
| `members/{id}/approve`, `members/{id}/reject` | `POST` | `members.member-approvals` | Approve charges admission / passbook / loan-form fees (returned in the list as `admissionFee`, `passBookFee`, `loanFormFee`). |
| `members/{id}/photo`, `/thumb`, `/signature` | `PUT` multipart field `file` (max 100 KB, jpeg/png) → `{ data: { fileId, url } }` | `members.members` | |
| `members/{id}/details` | `GET` → `{ data: { familyMembers[], house, land, asset, other, legacy } }` | `members.member-details` | |
| `members/{id}/details/family-members` | CRUD | `members.member-details` | |
| `members/{id}/details/house`, `/land`, `/asset`, `/other` | `PUT` (upsert) | `members.member-details` | |
| `members/search?q=&centerId=` | `GET` → max 20 `{ id, code, name, centerId, photoUrl, signatureUrl }` | any member-related page | Autocomplete used across transaction forms. |
| `members/{id}/summary` | `GET` → `{ data: { member, loans[], savingsAccounts[] } }`; each loan adds `principalBalance`, `scBalance`, `installmentNo`, `dueLoan`, `dueSc` (due as of the open day) and `fine` (always `0.00`: no fine rule) | any transaction page | Feeds "Loan List" / "Saving List" and the read-only boxes of special collection forms. |

### 3.4 Opening Entries

| Resource | Endpoints | Page key | Notes |
|---|---|---|---|
| `savings-accounts` | CRUD | `opening-entries.savings-account-opening` | body embeds `nominees[]`. `view=summary` returns the Savings Installment Update columns. `GET savings-accounts/next-no?memberId=&productId=`. |
| `savings-accounts/post-to-ledger` | `POST` | same | the list's `PostToLedger` button. |
| `cum-mis`, `cum-ais` | CRUD | `opening-entries.cum-mis`, `…cum-ais` | |
| `mra/welfare-activities`, `mra/remittance-activities`, `mra/training-summaries`, `mra/mfi-info` | CRUD | `opening-entries.mra-entry.*` | |

### 3.5 Transactions

All write endpoints here require an open business day (`422 DAY_NOT_OPEN` otherwise) and use it as the
transaction date; the client never sends the date.

| Resource | Endpoints | Page key (`transactions.` prefix) | Notes |
|---|---|---|---|
| `loans` | CRUD | `disbursements.loan-proposal` | Create = proposal (`status: proposed`). `GET loans/quote?productId=&amount=` → `{ loanInstallment, scInstallment, duration, scRate, scTotal, loanTerm }` for the read-only boxes (`POST loans/calculate` takes the same fields in the body). Edit/delete only while `proposed`. `GET loans/{id}/transactions`. `status` filter accepts a comma list. |
| `loans/{id}/approve`, `loans/{id}/reject` | `POST { approvedAmount? }` | `disbursements.loan-approvals-elegible` | |
| `loans/{id}/disburse` | `POST { transType, bankAccountId?, chequeNo?, chequeIssueDate?, installmentStartDate?, insuranceAmount? }` | `disbursements.loan-disbursements` | builds the schedule. `GET loans/{id}/schedule`. |
| `loans/{id}/partial-disburse` | `POST { amount, … }` | `disbursements.partial-disbursements` | |
| `collections/loan-sheet` | `GET ?centerId=&productId=&sort=&order=` → rows `{ loanId, member, product, loanTerm, installmentNo, loanInstallment, scInstallment, dueLoan, dueSc, principalBalance, loanPaid, scPaid, total }`; `POST { centerId, rows: [{ loanId, loanPaid, scPaid }] }` | `collections.loan-collections` | `POST …/loan-sheet/fill?percent=50` implements the `50%` button server-side (optional; the UI may compute it). |
| `collections/savings-sheet` | `GET ?centerId=&scheme=general|monthly`; `POST { centerId, rows: [{ savingsAccountId, deposit, withdrawal }] }` | `collections.savings-collections`, `collections.monthly-savings-collections` | |
| `collections` | `GET ?centerId=&memberId=` (all of today's entries, member-wise and samity sheet; rows are flat with `memberCode`, `memberName`, `productCode`, plus `source` `member`/`sheet` and `editable`, true only for member-wise rows); `POST { memberId, loans: [{ loanId, totalPaid }], savings: [{ savingsAccountId, deposit, withdrawal }] }`; `PUT/DELETE collections/{id}` | `collections.loan-and-saving-collections` | |
| `special-loan-collections` | LCD + `GET {id}` | `collections.special-loan-collections` | `kind=rebate` list/create for Rebate & Transfer (`trxType: rebate|transfer`). Body `{ loanId, trxType, totalPaid, bankAccountId?, chequeNo? }`; the server splits principal / service charge. |
| `special-savings-collections` | LCD | `collections.special-savings-collections` | body `{ savingsAccountId, savingInstallment, withdrawal, penalty, transType, bankAccountId?, chequeNo? }`. |
| `miscellaneous-entries` | CRUD | `collections.miscellaneous-entry` | |
| `corrections/loan-installments` | `GET` (history), `POST { from: { loanId, errorDate }, to: { loanId, loanInstallment, intInstallment } }` | `corrections-and-others.loan-corrections` | `GET corrections/loan-installments/source?loanId=&errorDate=` returns the read-only amounts. |
| `corrections/savings-installments` | `GET`, `POST { from: { savingsAccountId, errorDate }, to: { savingsAccountId, deposit, withdrawal } }` | `…savings-corrections` | |
| `corrections/disbursements` | `GET`, `POST { from: { loanId, errorDate }, to: { memberId, productId } }` | `…disburse-corrections` | |
| `corrections/savings-accounts` | `GET`, `POST { from: { savingsAccountId }, to: { memberId, productId } }` | `…savingsummarycorrection` | |
| `corrections/account-codes` | `GET ?date=&q=`, `PUT {voucherLineId} { accountId, debit, credit, narration }`, `POST` (mode add) | `…accounting-correction`, `…accounting-correction-code-add` | |
| `write-offs` | LCD; `GET ?stage=eligible`; `POST write-offs/{loanId}/final`; `GET`/`POST write-offs/{loanId}/recoveries` (body `{amount, transType, bankAccountId?, chequeNo?, remarks?}`; rule `LIMIT_EXCEEDED` above the written-off balance); `DELETE write-offs/recoveries/{trxId}` (same open day only) | `…writeoff-declaration`, `…writeoff-declaration-new` | |
| `account-closes` | LC | `…close-accounts` | |
| `immature-lts` | `GET ?savingsAccountId=`, `POST immature-lts/calc`, `POST` | `…immature-lts` | |
| `expire-infos` | CRUD | `…expire-info` | |
| `savings-interest-updates` | LC; sheet: `GET/POST collections/savings-interest-sheet` | `…savingsbankinterestupdate`, `…savings-bankinterest-update-new` | |

### 3.6 Transfers

| Resource | Endpoints | Page key |
|---|---|---|
| `member-transfers` | `GET ?centerId=&groupId=&q=` (candidates), `GET member-transfers/history`, `POST { rows: [{ memberId, newOfficeId, newCenterId, newGroupId }] }` | `transfers.member-transfer` |
| `employee-transfers` | `GET ?employeeId=`, `POST { employeeId, newOfficeId, releaseDate, joiningDate }` | `transfers.employee-transfer` |
| `disbursement-transfers` | `POST { loanId, trProductId, purposeId, duration, disburseDate, loanInstallment, installmentStartDate, interestInstallment }` | `transfers.disbursement-transfer` |
| `category-transfers` | LC | `transfers.membercategory-transfer` |

### 3.7 Accounts

| Resource | Endpoints | Page key (`accounts.account-entries.` prefix) | Notes |
|---|---|---|---|
| `acc-charts` | CRUD | `chart-of-accounts` | `GET acc-charts/tree`; `GET acc-charts/search?q=&transactionOnly=true&officeId=` for autocompletes. |
| `vouchers` | CRUD | `voucher-entries` | body `{ transactionType, bankAccountId?, description, reference?, lines: [{ accountId, debit, credit, narration? }] }`. Auto and posted vouchers are read-only. List rows add `transactionType` (`cash`, `bank`, `journal`), `debit`, `credit`, `office`. |
| `vouchers/reconcile` | `GET` (filters `dateFrom`, `dateTo`, `zoneId`, `purpose`, `voucherType`), `POST vouchers/reconcile/send { voucherIds[] }`, `POST vouchers/{id}/receive` | `reconcile-entries` | Rows add `receivedAt` (null until received) and `reconcileOffice`. |
| `budgets`, `budget-particulars`, `target-achievements`, `acc-notes` | CRUD | `budget`, `budget-particular`, `target-achievement`, `note-entries` | |
| `batch-postings` | `GET ?batchFileDate=&batchFileNo=`, `PUT` (bulk upsert `{ rows[] }`), `DELETE {id}`, `GET batch-postings/files` | `batchposting` | |

### 3.8 Security, audit, SMS

| Resource | Endpoints | Page key |
|---|---|---|
| `security/pages` | `GET` → full catalog (§7) | `security.organization-wise-page-permission` |
| `security/org-pages` | `GET` → `{ data: { pageKeys[] } }`, `PUT { pageKeys[] }` | same |
| `roles` | CRUD | `security.security-permission` |
| `security/roles/{id}/permissions` | `GET` → `{ data: [{ pageKey, name, menu, depth, selected, level }] }`, `PUT { permissions: [{ pageKey, level }] }` | same |
| `users` | CRUD (`password` write-only; `username` or `userName` accepted; `POST users/{id}/reset-password`) | `security.user-list` |
| `security/employee-office-map` | `GET ?employeeCode=&areaId=` → `{ data: { employee, offices: [{ id, code, name, assigned }] } }`, `PUT { employeeCode, officeIds[] }` | `security.employee-office-mapping` |
| `audit-trail` | L (filters `dateFrom`, `dateTo`, `action`, `userId`) | `security.audit-trail` |
| `audit-logs/{accounts|members|disbursements|loan-installments|savings-installments}` | L (filters `dateFrom`, `dateTo`, `userId`, `officeId`) | `audit-log.*` |
| `sms/config` | `GET`, `PUT { accountSid, authToken, phoneNo }` (token is never returned) | `security.sms-config` |
| `sms/logs` | L | `security.sms-loig` |
| `payment-logs` | L | `security.pnm-loig` |
| `sms/send` | `POST { memberId? , mobileNo?, message }` | `sms.send-sms` |
| `sms/queue` | L (filters `officeIds[]`, `q`, `dateFrom`, `dateTo`, `filterType=all|not_send|success|greetings`), `POST sms/queue/send { ids[]? }` | `sms.send-sms-bulk` |
| `sms/summary` | `GET ?officeIds=&dateFrom=&dateTo=` → rows `{ sentOn, smsCount }` | `sms.sms-report` |
| `sms/billing` | `GET ?officeIds=&dateFrom=&dateTo=` → one row per month `{ billNo, billDate, fromDate, toDate, smsCount, rate, amount, status: 'unbilled' }`; rate from setting `sms.rate` | `sms.sms-report` |

## 4. Dashboard

`GET /dashboard` →

```json
{ "data": {
  "repayment":  { "recoverable": "0.00", "collections": "0.00", "overdue": "0.00" },
  "profitLoss": { "income": "0.00", "expenditure": "0.00", "profitLoss": "0.00" },
  "progress":   { "admission": 0, "disburse": "0.00", "dropout": 0 },
  "members":    { "activeMembers": 0, "borrowers": 0, "waitingForLoan": 0 },
  "yearly":     [ { "year": 2026, "disbursement": "0.00", "loanRepaid": "0.00", "badLoan": "0.00", "overDue": "0.00", "savings": "0.00" } ],
  "ratio":      { "borrowers": 0, "dormantMembers": 0 },
  "overdueClassification": [ { "sl": 1, "range": "Regular Loan", "borrowers": 0 } ],
  "repaymentClassification": [ { "sl": 1, "title": "TotalCenter", "value": "0" } ]
} }
```

## 5. Lookups (sources for selects)

| Select source in 02 | Endpoint | Item shape |
|---|---|---|
| `lookups/{type}` | `GET /lookups/{type}` — types in 03 §2 (`gender`, `marital-status`, `home-type`, `education`, `occupation`, `relation`, `identity-type`, `citizenship`, `member-type`, `mfs`, `transaction-medium`, `holiday-type`, `samity-type`, `collection-type`, `center-type`, `death-type`, `welfare-activity`, `training-type`, `program`, `recon-purpose`, `bank`, `sms-type`) plus the fixed lists `weekdays`, `voucher-types`, `transaction-types`, `weeks`, `acc-categories`, `acc-modules`, `office-levels` | `{ code, name, nameBn }` |
| several at once | `GET /lookups?types=gender,marital-status,…` | `{ data: { gender: [...], … } }` |
| organisation lists | `GET /lookups/{type}` is read-only; maintenance: `POST/PUT/DELETE /lookups/{type}/{code}` (Administrator) | |
| geography | `GET /geo/countries`, `/geo/divisions?countryId=`, `/geo/districts?divisionId=`, `/geo/upazilas?districtId=`, `/geo/unions?upazilaId=`, `/geo/villages?unionId=`; `POST` on the last three to add a missing place | `{ id, code, name, nameBn }` |
| master data | the resource itself with `?all=true` — `offices`, `centers?officeId=`, `groups`, `employees`, `products?productType=`, `investors`, `member-categories`, `designations`, `roles`, `acc-notes`, `budget-particulars`, `passbook-stocks` | `{ id, code, name }` (+ resource fields) |
| autocompletes | `members/search`, `purposes?q=`, `acc-charts/search`, `offices?q=`, `employees?q=` | |
| a member's loans / accounts | `members/{id}/summary` | |

## 6. Files

`POST /files` (multipart `file`, `kind`) → `{ data: { id, url, mimeType, sizeBytes } }`; `GET /files/{id}` →
redirect to a signed URL (or streams the file with the local driver). Limits: member photo / thumb /
signature 100 KB, jpeg or png; logo 500 KB. Storage driver is chosen by `STORAGE_DRIVER` (`local` or `s3`
— any S3-compatible service: Cloudflare R2, AWS S3, Backblaze B2, MinIO…).

## 7. Menu and permission catalog

The catalog is the file [`catalog/pages.json`](../catalog/pages.json) (311 entries): every menu, page and
report with `key`, `name` (exact reference label), `menu`, `parentKey`, `depth`, `route`, `sortOrder`,
`inSidebar` and, for reports, `reportSlug`.

* `depth` 1 = top menu, 2 = page or sub-menu ("Depth 2" in Role Permission Setup), 3 = page under a sub-menu.
* Key rule: slug of the label, joined with the parent's key: `setup.products`,
  `transactions.collections.loan-collections`, `reports.daily.daily-loan-collection`,
  `accounts.account-reports.trial-balance`.
* `inSidebar: false` marks entries that exist in the reference's permission catalog but not in its sidebar
  (Application Settings, Schedulers, FamilyGrace, Time Setup, Approve Ceilling, Product Mapping, Designation,
  Holidays, Samity Add, Present Loan/Savings Details, Loan Collections SMS, Grid View, Pre Year Closing …).
  They can be granted like any page; screens for them are in the backlog.
* **Organization Wise Page Permission** shows depth-2 entries grouped by menu ("Menu Name - Setup");
  **Security Permission** shows depth-2 and depth-3 entries grouped by top menu ("Top Menu - Setup") with
  `Select`, `Sub Name`, `Depth`, `Security Level` (`Readonly` | `Full`).
* A page is visible to a user when it is enabled for the organisation **and** granted to the user's role
  (a sub-menu is visible when at least one child is). Granting a sub-menu at depth 2 grants its children
  unless a child has its own row. The Super Admin role bypasses both checks.

Top menus (in order): Home, Setup, Offices, Members, Opening Entries, Transactions, Transfers, Reports,
Accounts, Process, Security, Help, Select Office, Audit Log, SMS.

## 8. Process

`GET /process/status` → `{ data: { office, transactionDate, lastDayEnd, status, steps: { dayStarted,
autoVouchersGenerated, ledgerPosted, dayEnded }, lastRuns: [...] } }`

`POST /process/{slug}` → `{ data: { status: "success", message: "Process completed successfully", details: {…} } }`
or `422 BUSINESS_RULE`.

| slug | Body | Effect |
|---|---|---|
| `day-start` | `{ officeId?, businessDate }` | Opens the business day. |
| `auto-vouchers` | `{}` | Builds auto vouchers from the day's loan, savings and fee transactions. |
| `post-to-ledger` | `{}` | Posts the day's vouchers to `acc_ledger_balances`. |
| `day-end` | `{}` | Closes the day (requires the two steps above). |
| `day-initials` | `GET /process/day-initials?businessDate=` → offices with that day started; `DELETE /process/day-initials/{businessDayId}` undoes a day start that has no transactions. |
| `month-closing` | `{ processDate, force? }` | Month-end closing. Refused unless the last closed day is within 7 days of month end, or `force: true`. |
| `llp-voucher` | `{ processDate, preview?: true }` | Loan-loss-provision voucher (preview returns the lines without saving). |
| `half-yearly-interest` | `{}` | Calculates half-yearly savings interest (`GET /process/half-yearly-interest` lists the result). |
| `half-yearly-interest-add` | `{}` | Adds the calculated interest to the accounts. |
| `pre-year-closing`, `year-closing` | `{}` | Year-end closing. |

## 9. Reports

`GET /reports` → `{ data: [ { slug, name, groups: [{ group, label, sortOrder }], params: [...], buttons: [...],
implemented: true } ] }` (only reports the user may open). `GET /reports/{slug}` returns one definition. Definitions: [05-reports-catalog.md](05-reports-catalog.md).

Parameter definition: `{ key, label, type, source?, dependsOn?, options?, required?, default? }` with `type`
one of `select | autocomplete | date | year | month | checkbox | radio | number | readonly`; `source` is a
lookup endpoint of §5; `default: "businessDate"` means the current transaction date.

`POST /reports/{slug}/run` with `{ params: { … }, format: "json" | "pdf" | "xlsx", variant?: "ViewOfficeWise" }` →

```json
{ "data": {
  "title": "Daily Loan Collection",
  "header": { "organization": "…", "office": "0001 - …", "lines": ["Samity Code : 0017", "Samity Name : …"], "printDate": "2026-12-17" },
  "columns": [ { "key": "memberCode", "label": "Member Code", "align": "left", "type": "text" },
               { "key": "installment", "label": "Installment", "children": [ { "key": "loanInst", "label": "Loan", "type": "money" } ] } ],
  "groups":  [ { "label": "Item Code: 01.01", "rows": [ { "memberCode": "…" } ], "totals": { "loanInst": "0.00" }, "totalLabel": "Item-wise Total" } ],
  "totals":  { },
  "signatures": [ "Accountant", "Organizer" ]
} }
```

`format: "pdf" | "xlsx"` returns the file (`Content-Disposition: attachment`). A report that is in the catalog
but not built yet answers `501 { error: { code: "NOT_IMPLEMENTED" } }`; the UI shows "This report is not
available yet".

## 10. Health

`GET /health` → `{ status: "ok", version, time }` · `GET /health/ready` checks the database.

## Platform administration (several organisations)

Only users with `isPlatformAdmin` (the seeded admin of the first organisation); others get 403.

| Endpoint | Shape |
|---|---|
| `GET /platform/organizations` | rows `{ id, code, name, nameBn, address, appTitle, isActive, createdAt, userCount }` |
| `POST /platform/organizations` | `{ code, name, nameBn?, address?, appTitle?, headOfficeCode? = '100000', headOfficeName? = name, adminUsername, adminPassword (8+), adminFullName? }` → 201 row. Creates roles, page permissions, chart of accounts, account mapping, settings, head office (level 1) > Zone 01 > Area 101 > Head Office 99999, and the admin. Code already used: 409 `DUPLICATE`. |
| `PUT /platform/organizations/{id}` | `{ name?, nameBn?, address?, appTitle?, isActive? }` → row. Inactive blocks login and refresh; your own organisation cannot be deactivated (422 `INVALID_STATE`). |
| `POST /platform/organizations/{id}/reset-admin-password` | `{ password, username? }` (default: its first Super Admin) → 204; also unlocks the account. |


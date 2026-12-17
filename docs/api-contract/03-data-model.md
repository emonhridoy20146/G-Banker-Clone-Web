# 03 · Data Model (PostgreSQL)

Target: PostgreSQL 15+ (Neon or any hosted Postgres). Schema is managed with Drizzle migrations in
`src/db/schema/*` — this document is the design those files implement.

## 1. Conventions

* Table and column names are `snake_case`; the API exposes the same names in `camelCase`.
* Primary key `id bigint generated always as identity` (sent as a JSON number).
* Every business table has `org_id` → `organizations.id` (tenant-ready; one organisation is seeded).
  All unique keys are scoped by `org_id`.
* Standard audit columns on every table: `created_at timestamptz`, `created_by bigint → users`,
  `updated_at timestamptz`, `updated_by bigint → users`. They are not repeated below.
* Money: `numeric(18,2)`. Rates (percent): `numeric(9,4)`. Instalment factors: `numeric(12,6)`.
  Dates without time: `date`. Codes are `text` (leading zeros matter: `0001`, `01.01`).
* Enumerations are `text` with a `CHECK` constraint (easy to extend in a migration); the allowed values are
  written as `a | b | c`.
* Foreign keys are `ON DELETE RESTRICT` unless stated. Master rows that are referenced cannot be deleted
  (API answers `409 IN_USE`); child rows of a document (`*_lines`, nominees, schedules) are `ON DELETE CASCADE`.
* Every foreign key has an index. Financial tables are additionally indexed by `(office_id, business_date)`.
* Files (photos, signatures) are stored in object storage; the database keeps only a row in `files`.
* Running balances on `loans` and `savings_accounts` are maintained inside the same database transaction as
  the row in `loan_transactions` / `savings_transactions` that changes them.

## 2. Organisation and geography

**organizations** — `code` (unique), `name`, `name_bn`, `app_title`, `address`, `phone`, `email`,
`logo_file_id → files`, `currency` (default `BDT`), `fiscal_year_start_month` (default 7), `is_active`.

**offices** — `org_id`, `code` (unique per org), `name`, `name_bn`, `level` (1 Head/Consolidation, 2 Zone,
3 Area, 4 Branch), `parent_id → offices`, `first_level_id`, `second_level_id`, `third_level_id`,
`fourth_level_id` (denormalised ancestor path used by the HZAO filters and the list columns),
`operation_start_date`, `location`, `address`, `post_code`, `union_id → geo_unions`, `email`, `phone`,
`investor_id → investors`, `is_head_office bool`, `is_project_office bool`, `is_active`.

**geo_countries** (`code`, `name`), **geo_divisions** (`country_id`, `code`, `name`, `name_bn`),
**geo_districts** (`division_id`, …), **geo_upazilas** (`district_id`, …), **geo_unions** (`upazila_id`, …),
**geo_villages** (`union_id`, …). Seeded with Bangladesh divisions and districts; lower levels are added by
the organisation (inline "add" from the address selects).

**lookups** — small reference lists that the reference app keeps in drop-downs: `org_id` (null = system),
`type`, `code`, `name`, `name_bn`, `sort_order`, `is_active`; unique (`org_id`, `type`, `code`).
Types: `gender`, `marital_status`, `home_type`, `education`, `occupation`, `relation`, `identity_type`,
`citizenship`, `member_type`, `mfs`, `transaction_medium`, `holiday_type`, `samity_type`, `collection_type`,
`center_type`, `death_type`, `welfare_activity`, `training_type`, `program`, `recon_purpose`, `bank`,
`sms_type`.

**files** — `org_id`, `storage_key` (unique), `url`, `original_name`, `mime_type`, `size_bytes`, `kind`
(`member_photo | member_thumb | signature | logo | document`), `owner_table`, `owner_id`.

**settings** — `org_id`, `key`, `value jsonb`; unique (`org_id`, `key`). Holds Application Settings,
Schedulers, Time Setup, FamilyGrace, `help.links`, voucher numbering, half-year months, etc.

## 3. Setup

**products** — `code` (unique per org, e.g. `01.01`, `21.01`), `name`, `full_name`, `short_name`, `name_bn`,
`product_type` (`loan | savings`), `sc_rate`, `duration int`, `main_product_code`, `main_item_name`,
`loan_installment_factor`, `sc_installment_factor`, `savings_installment` money, `min_limit`, `max_limit`,
`sc_calc_method` (`F` flat | `D` declining), `payment_frequency` (`D | W | M`), `insurance_item_code`,
`insurance_item_rate`, `grace_period int`, `sub_main_category`, `late_fee_percentage`, `is_active`.

**investors** — `code`, `name`.
**purposes** — `code`, `name`, `main_sector`, `main_sector_name`, `sub_sector`, `sub_sector_name`.
**holidays** — `office_id` (null = all branches), `holiday_type`, `business_date`, `description`;
unique (`org_id`, `office_id`, `business_date`). Weekly holidays are in `settings` (`holiday.weekly`, day numbers 0 = Sunday … 6 = Saturday; seed `[5]` = Friday).
**designations** — `code`, `name`.
**approval_ceilings** — `role_id → roles`, `product_id` (null = any), `max_amount`.
**product_account_map** — `product_id`, `event` (`disbursement | principal_collection | sc_collection |
savings_deposit | savings_withdrawal | savings_interest | penalty | write_off | rebate | fee_admission |
fee_passbook | fee_loan_form | insurance | misc`), `debit_account_id → acc_charts`, `credit_account_id →
acc_charts`; unique (`org_id`, `product_id`, `event`). This is "Product Mapping": it drives auto vouchers.
**office_account_map** — `office_id`, `account_id → acc_charts`; primary key (`office_id`, `account_id`).
This is "Account Mapping": which chart accounts an office may use.

## 4. Offices: samities and staff

**centers** (Samity) — `office_id`, `code` (auto, unique per office, 4 digits), `name`, `center_type`
(`samity`), `samity_type` (`female | male | mixed`), `collection_type` (`regular | …`), `location`,
`employee_id → employees` (field officer), `collection_day` (0–6, Saturday = 0), `collection_date`,
`opening_date`, `center_time time`, `status` (`active | drop`), `category_id → member_categories`,
`country_id`, `division_id`, `district_id`, `upazila_id`, `union_id`, `village_id`, `zip_code`, `address`,
`center_chief`, `asso_center_chief`, `panel_member`.

**employees** — `office_id` (current), `code` (unique per org), `name`, `name_bn`, `designation_id`,
`guardian_name`, `address`, `phone`, `email`, `gender`, `birth_date`, `joining_date`, `status`
(`active | inactive`), `release_date`.
**employee_history** — `employee_id`, `office_id`, `joining_date`, `release_date` (Employee Transfer).
**employee_office_map** — `employee_id`, `office_id`; primary key both (which offices a user can work in).
**working_area_logs** — `office_id`, `program`, `working_area`, `no_of_upazila`, `no_of_municipality`,
`no_of_village`, `self_emp_male`, `self_emp_female`, `paid_emp_male`, `paid_emp_female`,
`paid_emp_outside_male`, `paid_emp_outside_female`, `entry_date`.

## 5. Members

**groups** — `office_id`, `code` (unique per office), `formation_date`, `status` (`active | inactive`).
**member_categories** — `code`, `name`, `short_name`, `name_bn`, `savings_code`, `admission_fee`,
`loan_form_fee`, `passbook_fee`.
**passbook_stocks** — `office_id`, `lot_no`, `qty`, `starting_no`, `last_issue_no`.
**passbook_registers** — `office_id`, `center_id`, `member_id`, `stock_id → passbook_stocks`,
`passbook_no`, `issue_date`; unique (`stock_id`, `passbook_no`).

**members** — `office_id`, `center_id`, `group_id`, `category_id`, `code` (unique per org; office code +
8-digit serial, e.g. `000100001564`), `old_code`,
`name`, `name_bn`, `father_name`, `father_name_bn`, `mother_name`, `mother_name_bn`, `spouse_name`,
`marital_status`,
present address: `pre_country_id`, `pre_division_id`, `pre_district_id`, `pre_upazila_id`, `pre_union_id`,
`pre_village_id`, `pre_zip_code`, `pre_address`;
permanent address: `per_*` (same eight columns), `same_as_present bool`;
`national_id`, `smart_card_no`, `other_id_type`, `other_id_no`, `birth_date`, `place_of_birth`,
`citizenship`, `gender`, `admission_date`, `home_type`, `education`, `family_member_count`, `email`,
`phone`, `family_phone`, `reference_name`, `co_applicant_name`, `occupation`, `total_wealth`, `member_type`,
`tin`, `tax_amount`, `uses_mfs`, `transaction_medium`,
`photo_file_id → files`, `thumb_file_id → files`, `signature_file_id → files`,
`status` (`pending | active | rejected | inactive | dropout | expired`), `approved_at`, `approved_by`,
`admission_fee`, `passbook_fee`, `loan_form_fee` (charged at approval), `release_date`.
Indexes: (`org_id`, `code`) unique; (`center_id`); (`national_id`); trigram index on `name`.

Member Details (one member → many rows / one row):

* **member_family_members** — `member_id`, `name`, `age`, `gender`, `relationship`, `occupation`,
  `second_occupation`, `can_write_letter`, `can_write_address`, `finished_class_five`,
  `dropped_before_class_five`, `is_studying`, `can_sign`, `national_id`, `mobile_no`, `marital_status`,
  `physical_disability bool`, `social_security`.
* **member_house_infos** (unique `member_id`) — `wall_materials text[]`, `roof_materials text[]`,
  `ownership` (`own | others | on_khas_land | on_others_land`), `homestead_decimal`, `house_count`,
  `main_house_rooms`, `other_houses`, `roof_material`, `wall_material`, `floor_material`.
* **member_land_infos** (unique `member_id`) — `land_vita`, `land_krishi`, `land_bagan`, `land_pukur`,
  `land_onabadi`, `land_bondhok_deya`, `land_borga_deya`, `land_bondhok_neya`, `land_borga_neya`,
  `khash_land` (all bool), `borga_condition`.
* **member_asset_infos** (unique `member_id`) — `cow`, `goat`, `sheep`, `duck`, `hen`, `other_livestock`,
  `bed`, `chair`, `table`, `cycle`, `radio`, `ornament`, `other_assets` (int), `agri_land_decimal`,
  `pond_land_decimal`, `fallow_land_decimal`.
* **member_other_infos** (unique `member_id`) — `water_source` (`tubewell | river | canal | pond | filter |
  psf | rain | supply | other`), `has_latrine bool`.
* The four legacy panels (Family/Home/Land/Asset Information without "New") are stored as
  `member_legacy_details` (`member_id`, `panel`, `data jsonb`).

**expire_infos** — `office_id`, `center_id`, `member_id`, `death_type` (`guarantor | member`), `product_id`,
`relation`, `expiry_name`, `expire_date`, `cause_of_death`.

## 6. Savings

**savings_accounts** — `office_id`, `center_id`, `member_id`, `product_id`, `account_no int` ("NoOfAccount";
unique per member + product), `opening_date`, `savings_installment`, `interest_rate`, `matured_date`,
`ref_employee_id`, `status` (`active | matured | closed`), `closed_date`,
running totals: `deposit_total`, `withdrawal_total`, `interest_total` (Cum. Int.), `monthly_interest`,
`penalty_total`, `balance`, `last_trx_date`.
**savings_nominees** — `savings_account_id` (cascade), `name`, `father_name`, `relation`, `address`,
`allocation_pct`; check: allocations of one account sum to 100.
**savings_transactions** — `office_id`, `center_id`, `member_id`, `savings_account_id`, `business_date`,
`kind` (`opening | deposit | withdrawal | interest | penalty | transfer_in | transfer_out | closing |
correction`), `deposit`, `withdrawal`, `interest`, `penalty`, `balance_after`, `trans_type`
(`cash | bank | transfer`), `bank_account_id → acc_charts`, `cheque_no`, `source` (`sheet | member |
special | interest_update | process | opening | correction`), `employee_id`, `is_posted`, `voucher_id`,
`reverses_id → savings_transactions`, `remarks`.

**savings_interest_calcs** — `office_id`, `savings_account_id`, `period_start`, `period_end`, `balance` (sum of
month-end balances in the half year), `interest_rate`, `interest` (= balance × rate / 1200), `is_added`,
`added_date`; unique (`savings_account_id`, `period_end`). Written by the Half Yearly Saving Interest
process and turned into `interest` savings transactions by Add Half Yearly Saving Interest.

## 7. Loans

**loans** — `office_id`, `center_id`, `member_id`, `product_id`, `investor_id`, `purpose_id`, `employee_id`,
`loan_no` (unique per org), `loan_term int` (member's cycle number for this product), `frequency_mode`
(`D | W | M`), `disbursement_type` (`once | partial`), `applied_amount`, `approved_amount`,
`principal_amount` (disbursed so far), `sc_rate`, `duration`, `loan_installment`, `sc_installment`,
`sc_total` (total service charge), `insurance_amount`, `co_applicant_name`, `passbook_register_id`,
`trans_type` (`cash | bank`), `bank_name`, `branch_name`, `cheque_no`, `cheque_issue_date`,
`emp_self_full_male`, `emp_self_full_female`, `emp_self_part_male`, `emp_self_part_female`,
`emp_wage_full_male`, `emp_wage_full_female`, `emp_wage_part_male`, `emp_wage_part_female`,
`status` (`proposed | approved | rejected | disbursed | paid_off | written_off | transferred`),
`proposal_date`, `approve_date`, `approved_by`, `disburse_date`, `installment_start_date`, `expiry_date`,
running totals: `principal_paid`, `sc_paid`, `fine_paid`, `rebate_amount`, `installments_paid int`,
`last_trx_date`, `paid_off_date`.
Derived in queries: `principal_balance = principal_amount − principal_paid`,
`sc_balance = sc_total − sc_paid − rebate_amount`.
Constraint: one open (`proposed | approved | disbursed`) loan per member + product unless the product allows
dual loans (setting `loan.allow_dual`).

**loan_schedules** — `loan_id` (cascade), `installment_no`, `due_date`, `principal_due`, `sc_due`,
`principal_paid`, `sc_paid`, `paid_date`; unique (`loan_id`, `installment_no`).
**loan_transactions** — `office_id`, `center_id`, `member_id`, `loan_id`, `business_date`, `kind`
(`disbursement | partial_disbursement | collection | special_collection | rebate | transfer_in |
transfer_out | write_off | post_write_off_recovery | correction`), `principal`, `service_charge`, `fine`,
`total`, `installment_no`, `trans_type` (`cash | bank | transfer`), `bank_account_id`, `cheque_no`, `source`
(`sheet | member | special | process | transfer | correction`), `employee_id`, `is_posted`, `voucher_id`,
`reverses_id`, `remarks`.
**write_offs** — `loan_id` (unique), `office_id`, `center_id`, `member_id`, `declare_date`,
`write_off_principal`, `write_off_interest`, `stage` (`declared | final`), `final_date`.
**miscellaneous_entries** — `office_id`, `center_id`, `member_id`, `product_id`, `entry_date`, `amount`,
`remarks`, `is_posted`, `voucher_id`.
**account_closes** — `savings_account_id` (unique), `office_id`, `center_id`, `member_id`,
`transaction_date`, `balance`.
**member_transfers** — `member_id`, `from_office_id`, `from_center_id`, `from_group_id`, `to_office_id`,
`to_center_id`, `to_group_id`, `transfer_date`, `old_member_code`, `new_member_code`.
**category_transfers** — `office_id`, `center_id`, `member_id`, `from_category_id`, `to_category_id`,
`from_product_id`, `to_product_id`, `saving_balance`, `transfer_date`.
**disbursement_transfers** — `loan_id` (old), `new_loan_id`, `from_product_id`, `to_product_id`,
`transfer_date`, `principal_balance`, `sc_balance`.

## 8. Opening balances and regulator data

**cum_mis** — `office_id`, `center_id`, `product_id`, `report_item`, `investor_id`, `gender`,
`no_of_loanee`, `no_of_loan`, `upto_disbursement`, `upto_recovery`, `upto_admission`, `upto_dropout`,
`upto_fully_repaid`, `upto_deposit`, `upto_interest`, `upto_withdrawal`, `write_off_loan`,
`write_off_interest`, `mis_date`.
**cum_ais** — `office_id`, `account_id → acc_charts`, `recon_purpose_code`, `voucher_type`
(`debit | credit`), `voucher_no`, `reference`, `debit`, `credit`, `narration`, `ais_date`.
**mra_welfare_activities** — `office_id`, `activity_date`, `activity`, `surplus_microfinance`,
`surplus_other`, `own_fund`, `donation`, `other_source`, `area_covered`, `no_of_beneficiaries`, `duration`,
`expenditure`, `surplus_deficit`.
**mra_remittance_activities** — `office_id`, `no_of_client`, `remitted_amount`, `commission`, `linked_bank`,
`remark`, `transaction_date`.
**mra_training_summaries** — `office_id`, `training_type`, `training_date`, `no_of_participants`,
`course_name`, `cost_general_fund`, `cost_micro_finance`, `cost_donation`, `other_cost_source1..3`,
`cost_amount1..3`.
**mra_mfi_infos** — `mfi_name`, `license_no`, `ho_address`, `ho_email`, `ho_web_address`, `ho_phone`.

## 9. Accounts

**acc_charts** — `code` (unique per org, e.g. `1101.1`), `name`, `level` (1–5), `parent_id`,
`first_id`, `second_id`, `third_id`, `fourth_id`, `fifth_id` (ancestor path), `is_transaction bool`,
`nature` (`debit | credit`), `module` (`accounting | loan | savings`), `office_level`
(`branch | area | zone | head`), `category` (`asset | liability | income | expenditure`),
`note_id → acc_notes`, `is_cash bool`, `is_bank bool`, `is_active`.
**acc_notes** — `note_no`, `name`, `is_active`.
**vouchers** — `office_id`, `voucher_no` (text `"{seq}-{year}"`, unique per office), `seq int`,
`fiscal_year int`, `trx_date`, `voucher_type` (`CA` cash | `BA` bank | `JV` journal), `side`
(`debit | credit | journal`), `description`, `reference`, `bank_account_id → acc_charts`,
`recon_purpose_code`, `is_auto bool`, `source_module`, `source_ref`, `is_posted bool`, `posted_at`,
`reconcile_status` (`none | sent | received`), `reconcile_office_id → offices`, `total_debit`,
`total_credit`; check `total_debit = total_credit`.
**voucher_lines** — `voucher_id` (cascade), `line_no`, `account_id → acc_charts`, `debit`, `credit`,
`narration`; check exactly one of `debit`, `credit` is non-zero.
**acc_ledger_balances** — `office_id`, `account_id`, `business_date`, `debit`, `credit`; primary key
(`office_id`, `account_id`, `business_date`). Written by Post To Ledger; all accounting reports read from
it (plus `cum_ais` as opening balance).
**budgets** — `office_id`, `budget_type` (`financial | program`), `budget_year`, `budget_date`,
`account_id`, `amount`.
**budget_particulars** — `name`.
**target_achievements** — `office_id`, `particular_id → budget_particulars`, `target_current_year`,
`target`, `target_date`, `product_id`.
**batch_postings** — `batch_file_date`, `batch_file_no`, `tr_date`, `office_id`, `unit_name`, `account_id`,
`voucher_type`, `narration`, `credit`, `debit`, `is_posted`, `voucher_id`.

## 10. Business day and processes

**business_days** — `office_id`, `business_date`, `status` (`open | closed`), `started_at`, `started_by`,
`ended_at`, `ended_by`, `auto_vouchers_at`, `ledger_posted_at`; unique (`office_id`, `business_date`);
partial unique index: one `open` day per office.
**period_closings** — `office_id`, `kind` (`month | half_year | pre_year | year`), `period_end date`,
`closed_at`, `closed_by`; unique (`office_id`, `kind`, `period_end`).
**process_runs** — `office_id`, `slug`, `business_date`, `params jsonb`, `status`
(`running | success | failed`), `message`, `started_at`, `finished_at`, `run_by`.

Rules enforced by the API (see 01 §4.1): transactions are accepted only on the office's open business day;
a day cannot be started on a holiday or while the previous day is open; Complete Work Process requires auto
vouchers generated and ledger posted; a closed month rejects new days inside it.

## 11. Security, audit and SMS

**users** — `org_id`, `username` (unique per org; equals the employee code), `full_name`, `email`,
`password_hash`, `role_id → roles`, `employee_id → employees`, `is_active`, `last_login_at`,
`failed_login_count`, `locked_until`.
**roles** — `name` (unique per org), `is_system bool`. Seeded: Super Admin, Administrator, Manager,
Accountant, FO.
**pages** — the permission catalog (global, seeded from `catalog/pages.json`): `key` (unique), `menu`,
`parent_key`, `name`, `depth` (1 menu, 2 page or sub-menu, 3 page under a sub-menu), `route`, `sort_order`.
**org_pages** — `org_id`, `page_id`; primary key both (Organization Wise Page Permission).
**role_permissions** — `role_id`, `page_id`, `level` (`readonly | full`); primary key (`role_id`, `page_id`).
**refresh_tokens** — `user_id`, `token_hash` (unique), `expires_at`, `revoked_at`, `ip`, `user_agent`.
**audit_trail** — `org_id`, `office_id`, `user_id`, `at timestamptz`, `ip`, `page`, `action`
(`create | update | delete | login | logout | process | view`), `request_type`, `url`, `detail jsonb`.
Index (`org_id`, `at desc`).
**correction_logs** — `org_id`, `office_id`, `user_id`, `kind` (`accounts | members | disbursements |
loan_installments | savings_installments`), `business_date`, `ref_table`, `ref_id`, `before jsonb`,
`after jsonb`, `created_at`. The five Audit Log pages are flat projections of `before` / `after`.
**sms_config** — `org_id` (unique), `provider`, `account_sid`, `auth_token_enc` (encrypted at rest),
`phone_no`, `is_active`.
**sms_queue** — `office_id`, `member_id`, `mobile_no`, `message`, `sms_type`, `status`
(`not_sent | success | failed`), `message_length`, `sms_count`, `queued_at`, `sent_at`, `error`.
(The SMS Log page reads the same table; a sent row is the log.)
**payment_logs** — `office_id`, `center_id`, `loan_id`, `paid_at`, `currency`, `amount`, `withheld`,
`payment_identity` (PNM log; filled by an external payment adapter).

## 12. Relationship overview

```
organizations ─┬─ offices (tree, 4 levels) ─┬─ centers ─┬─ members ─┬─ savings_accounts ── savings_transactions
               │                            │           │           ├─ loans ─┬─ loan_schedules
               │                            │           │           │         └─ loan_transactions
               │                            │           │           └─ member_* detail tables, files
               │                            │           └─ employees (field officer)
               │                            ├─ business_days, period_closings, process_runs
               │                            └─ vouchers ── voucher_lines ── acc_charts (tree, 5 levels)
               ├─ products, investors, purposes, member_categories, lookups, settings
               └─ users ── roles ── role_permissions ── pages ── org_pages
```

## 13. Number generation

| Number | Rule |
|---|---|
| Samity code | next 4-digit serial inside the office (`0017`) |
| Member code | office code (4) + 8-digit serial inside the office (`000100001564`) |
| Loan no | member code + `-` + product code + `-` + loan term |
| Savings "NoOfAccount" | next integer per member + product, starting at 1 |
| Voucher no | `{seq}-{calendar year of trx date}`, `seq` restarts every year per office (`472-2026`) |

Serials are taken from a `counters` table (`org_id`, `scope`, `key`, `value`) updated with
`INSERT … ON CONFLICT … DO UPDATE … RETURNING` inside the business transaction, so numbers never collide.

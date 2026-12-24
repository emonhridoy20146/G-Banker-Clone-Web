import { helpPage, ManageDayInitialPage, SettingsPage } from "@/components/pages/misc/MiscPages";
import { OrgPagesPage, RolePermissionsPage } from "@/components/pages/security/PermissionPages";
import { ChangePasswordPage, EmployeeOfficeMapPage, SmsConfigPage } from "@/components/pages/security/SecurityForms";
import { OrganizationsPage } from "@/components/pages/platform/OrganizationsPage";
import { AccountMappingPage } from "@/components/pages/setup/AccountMappingPage";
import { BulkSmsPage, SendSmsPage, SmsBillingPage, SmsReportPage, SmsSummaryPage } from "@/components/pages/sms/SmsPages";
import type { Row } from "@/lib/util";
import { c, dateRange, f, opt } from "../helpers";
import type { ColumnDef, CrudPage, FieldDef, PageDef } from "../types";

/** Read-only log screens show 20 rows a page in the reference. */
const LOG_PAGE_SIZE = 20;

const logFilters = (): FieldDef[] => [
  ...dateRange(),
  f.select("userId", "User", "users", { emptyLabel: "View All" }),
  f.select("officeId", "Office", "offices", { emptyLabel: "View All" }),
];

/** A read-only list page (no Add, Edit or Delete). */
function logPage(route: string, api: string, title: string, crumbs: string[], columns: ColumnDef[], filters: FieldDef[] = logFilters()): CrudPage {
  return {
    kind: "crud",
    route,
    api,
    crumbs,
    list: { title, columns, filters, addLabel: false, canEdit: false, canDelete: false, pageSize: LOG_PAGE_SIZE },
  };
}

/* Audit Log rows: `{ officeCode, officeName, userCode, userName, businessDate, createdAt, before: {…}, after: {…} }`. */
const who = [c("userCode", "User"), c("userName", "User Name"), c("officeCode", "Office Code"), c("officeName", "OfficeName")];
const memberChange = [
  c("before.memberCode", "Old Mem.Code"),
  c("after.memberCode", "Member Code"),
  c("before.memberName", "Old Mem.Name"),
  c("after.memberName", "Mem.Name"),
];

const auditLogPages: PageDef[] = [
  logPage("/audit-log/accounts", "audit-logs/accounts", "Accounts Audit Trail", ["AuditLog", "Accounts"], [
    c("officeCode", "Office Code"),
    c("userCode", "User Code"),
    c("userName", "User Name"),
    c("before.trxDate", "Prev. Date", "date"),
    c("before.accountCode", "Account Code"),
    c("before.accountName", "Account Name"),
    c("before.debit", "Prev.Debit", "money"),
    c("before.credit", "Prev.Credit", "money"),
    c("after.accountCode", "Cur.Account Code"),
    c("after.accountName", "Cur.Account Name"),
    c("after.debit", "Cur.Debit", "money"),
    c("after.credit", "Cur.Credit", "money"),
    c("createdAt", "Create. Date", "datetime"),
  ]),
  logPage("/audit-log/members", "audit-logs/members", "Member Audit Trail", ["AuditLog", "Members"], [
    c("officeCode", "Office Code"),
    c("userCode", "User Code"),
    c("userName", "User Name"),
    c("createdAt", "Create. Date", "datetime"),
    c("before.centerCode", "Samity Code"),
    c("before.centerName", "Samity Name"),
    c("after.centerCode", "NewSamity Code"),
    c("after.centerName", "NewSamity Name"),
    c("before.memberCode", "Member Code"),
    c("before.memberName", "Member Name"),
    c("after.memberName", "NewMember Name"),
    c("before.address", "Address"),
    c("after.address", "NewAddress"),
    c("before.categoryCode", "Cate.Code"),
    c("after.categoryCode", "NewCate.Code"),
    c("before.gender", "Gender"),
    c("after.gender", "NewGender"),
    c("before.refereeName", "RefereeName"),
    c("after.refereeName", "NewRef."),
    c("before.nationalId", "NationalID"),
    c("after.nationalId", "NewNationalID"),
    c("before.birthDate", "Birth Date", "date"),
    c("after.birthDate", "NewBirth Date", "date"),
    c("before.joiningDate", "Join Date", "date"),
    c("after.joiningDate", "NewJoin Date", "date"),
    c("before.phoneNo", "PhoneNo"),
    c("after.phoneNo", "NewPhoneNo"),
  ]),
  logPage("/audit-log/disbursements", "audit-logs/disbursements", "Disbursement Audit Trail", ["AuditLog", "Disbursements"], [
    ...who,
    ...memberChange,
    c("before.centerCode", "Old Samity"),
    c("after.centerCode", "Samity"),
    c("before.centerName", "Old Samity Name"),
    c("after.centerName", "Samity Name"),
    c("before.productCode", "Old Prod.Code"),
    c("before.productName", "Old Prod.Name"),
    c("after.productCode", "Prod.Code"),
    c("after.productName", "Prod.Name"),
    c("before.principalAmount", "Prev.DisLoan", "money"),
    c("after.principalAmount", "New.DisLoan", "money"),
    c("before.disburseDate", "OldDis. Date", "date"),
    c("businessDate", "Date", "date"),
  ]),
  logPage("/audit-log/loan-installments", "audit-logs/loan-installments", "LoanInstallment Audit Trail", ["AuditLog", "LoanInstallments"], [
    ...who,
    ...memberChange,
    c("after.centerCode", "Samity"),
    c("after.centerName", "Samity Name"),
    c("before.productCode", "OldProduct"),
    c("before.productName", "Old Prod.Name"),
    c("after.productCode", "Prod.Code"),
    c("after.productName", "Prod.Name"),
    c("after.loanPaid", "LoanPaid", "money"),
    c("after.intPaid", "IntPaid", "money"),
    c("before.loanPaid", "OldLoanPaid", "money"),
    c("before.intPaid", "OldIntPaid", "money"),
    c("before.trxDate", "OldTrx. Date", "date"),
    c("businessDate", "Date", "date"),
  ]),
  logPage("/audit-log/savings-installments", "audit-logs/savings-installments", "SavingInstallmentCorrection Audit Trail", ["AuditLog", "SavingsInstallments"], [
    ...who,
    ...memberChange,
    c("after.centerCode", "Samity"),
    c("after.centerName", "Samity Name"),
    c("before.productCode", "Old Prod.Code"),
    c("before.productName", "Old Prod.Name"),
    c("after.productCode", "Prod.Code"),
    c("after.productName", "Prod.Name"),
    c("before.deposit", "Deposit", "money"),
    c("after.withdrawal", "Withdrawal To", "money"),
    c("after.deposit", "Deposit To", "money"),
    c("before.withdrawal", "Withdrawal", "money"),
    c("before.trxDate", "TransactionDate", "date"),
    c("businessDate", "Correction Date", "date"),
  ]),
];

const passwordsMatch = (v: Row) => (v.password && v.password !== v.confirmPassword ? "Password and Confirm Password do not match." : null);

const securityPages: PageDef[] = [
  { kind: "custom", route: "/security/org-pages", title: "Organization Wise Page Permission", component: OrgPagesPage },
  { kind: "custom", route: "/security/role-permissions", title: "Security Permission", component: RolePermissionsPage },
  {
    kind: "crud",
    route: "/security/users",
    api: "users",
    crumbs: ["User", "Index"],
    list: {
      title: "Login User List",
      addLabel: "Add New Login",
      filters: [f.select("userId", "User Name", "users", { emptyLabel: "Please Select" })],
      columns: [c("username", "User Name"), c("fullName", "Full Name"), c("email", "Email"), c("role.name", "Role Name")],
    },
    form: {
      title: "Login User Create",
      columns: 1,
      layout: "horizontal",
      sections: [
        {
          fields: [
            f.ac("employeeId", "Employee", "employees", { placeholder: "Type employee code or name", fill: { username: "code", fullName: "name" }, lockedOnEdit: true }),
            f.text("username", "User Name", { required: true, lockedOnEdit: true, help: "Filled from the employee code." }),
            f.text("fullName", "Full Name", { required: true }),
            { key: "email", label: "Email", type: "email" },
            f.select("roleId", "Role", "roles", { required: true }),
            { key: "password", label: "Password", type: "password", help: "Leave blank to keep the current password when editing." },
            { key: "confirmPassword", label: "Confirm Password", type: "password", transient: true },
          ],
        },
      ],
      check: passwordsMatch,
      toBody: (b: Row) => {
        const { password, ...rest } = b;
        return password ? b : rest;
      },
    },
  },
  { kind: "custom", route: "/security/employee-office-map", title: "Employee Office Mapping", component: EmployeeOfficeMapPage },
  { kind: "custom", route: "/security/change-password", title: "Change Password", component: ChangePasswordPage },
  logPage(
    "/security/audit-trail",
    "audit-trail",
    "Audit Trail",
    ["AuditTrail", "Index"],
    [
      c("createdAt", "Date", "datetime"),
      c("ip", "IP"),
      c("user.name", "User"),
      c("page", "Page"),
      c("action", "Action"),
      c("requestType", "Request Type"),
      c("url", "URL"),
      c("officeCode", "OfficeCode"),
      c("detail", "Detail"),
    ],
    [
      ...dateRange(),
      f.choice("action", "Action", [opt("create", "Create"), opt("update", "Update"), opt("delete", "Delete"), opt("login", "Login")], { emptyLabel: "View All" }),
      f.select("userId", "User", "users", { emptyLabel: "View All" }),
    ],
  ),
  { kind: "custom", route: "/security/sms-config", title: "SMS Config", component: SmsConfigPage },
  logPage(
    "/security/sms-log",
    "sms/logs",
    "SMS List",
    ["SmsLog", "Index"],
    [c("member.name", "Member"), c("sentAt", "Sent Date", "datetime"), c("receiver", "Receiver"), c("text", "SMS Text"), c("type", "Type"), c("status", "Status")],
    [
      ...dateRange(),
      f.text("memberCode", "Member Code"),
      f.select("smsType", "SMS Type", "lookups/sms-type", { emptyLabel: "View All" }),
      f.choice("status", "SMS Status", [opt("pending", "Pending"), opt("sent", "Sent"), opt("failed", "Failed")], { emptyLabel: "View All" }),
    ],
  ),
  logPage(
    "/security/payment-log",
    "payment-logs",
    "SMS List",
    ["PaymentLog", "Index"],
    [
      c("center.name", "Center"),
      c("loanNo", "Loan No"),
      c("date", "Date", "date"),
      c("currency", "Currency"),
      c("amount", "Amount", "money"),
      c("withheld", "Withheld", "money"),
      c("paymentIdentity", "Payment Identity"),
    ],
    [...dateRange(), f.text("memberCode", "Member Code")],
  ),
];

const smsPages: PageDef[] = [
  { kind: "custom", route: "/sms/send", title: "Send SMS", component: SendSmsPage },
  { kind: "custom", route: "/sms/bulk", title: "Send SMS(Bulk)", component: BulkSmsPage },
  { kind: "custom", route: "/sms/report/summary", title: "Sent Log SMS Summary", component: SmsSummaryPage },
  { kind: "custom", route: "/sms/report/billing", title: "SMS Billing", component: SmsBillingPage },
  { kind: "custom", route: "/sms/report", title: "SMS Report", component: SmsReportPage },
];

const helpPages: PageDef[] = [
  { kind: "custom", route: "/help/manual", title: "Core Manual", component: helpPage("Core Manual", "manual", "user manual") },
  { kind: "custom", route: "/help/report-tools-manual", title: "Report Writing Tools", component: helpPage("Report Writing Tools", "reportToolsManual", "report writing tools manual") },
  { kind: "custom", route: "/help/report-tools", title: "Report Writing Tools", component: helpPage("Report Writing Tools", "reportTools", "report writing tools") },
  { kind: "custom", route: "/help/member-portal", title: "Member Portal", component: helpPage("Member Portal", "memberPortal", "member portal") },
  { kind: "custom", route: "/help/mobile-app", title: "Mobile App Download", component: helpPage("Mobile App Download", "mobileApp", "mobile app download") },
];

const otherPages: PageDef[] = [
  { kind: "custom", route: "/setup/account-mapping", title: "Account Mapping", component: AccountMappingPage },
  { kind: "custom", route: "/setup/settings", title: "Application Settings", component: SettingsPage },
  { kind: "custom", route: "/process/day-initials", title: "Manage Day Initial", component: ManageDayInitialPage },
  /* Not in the reference: the platform owner's list of organisations (multi-tenant installs). */
  { kind: "custom", route: "/platform/organizations", title: "Organizations", component: OrganizationsPage },
];

/** Security, Audit Log, SMS, Help and the remaining single screens. */
export const adminPages: PageDef[] = [...securityPages, ...auditLogPages, ...smsPages, ...helpPages, ...otherPages];

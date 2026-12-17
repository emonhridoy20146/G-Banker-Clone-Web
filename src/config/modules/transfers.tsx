import { MemberTransferPage } from "@/components/pages/transfers/MemberTransferPage";
import type { Option } from "@/lib/options";
import type { Row } from "@/lib/util";
import { c, centerField, f, officeField } from "../helpers";
import type { PageDef } from "../types";
import { LOAN_INFO_FILL, memberLoanField, memberPicker, ro, savingsLabel, type SavingsSummary } from "./txShared";

/** Form grid width used by the reference transfer screens. */
const TWO_COLUMNS = 2;

const memberInfo = (row: Row) => {
  const m = (row.member ?? {}) as Row;
  return `${m.code ?? ""} ${m.name ?? ""}`.trim();
};

/** Transfers menu: move members, employees, loans and member categories. */
export const transfersPages: PageDef[] = [
  {
    kind: "custom",
    route: "/transfers/members",
    title: "Member Transfer",
    component: function MemberTransfer() {
      return <MemberTransferPage route="/transfers/members" title="Member Transfer" crumbs={["MemberTransfer", "Index"]} />;
    },
  },
  {
    kind: "crud",
    route: "/transfers/employees",
    api: "employee-transfers",
    crumbs: ["EmployeeHistory", "Index"],
    list: {
      title: "Employee History List",
      addLabel: "Create New",
      canEdit: false,
      canDelete: false,
      filters: [f.select("employeeId", "EmployeeID", "employees", { emptyLabel: "Please Select" })],
      columns: [
        c("employee.name", "Employee Name"),
        c("office.name", "Office Name"),
        c("joiningDate", "Joining Date", "date"),
        c("releaseDate", "Release Date", "date"),
      ],
    },
    form: {
      title: "Employee History Create",
      columns: 1,
      layout: "horizontal",
      sections: [
        {
          fields: [
            f.select("employeeId", "EmployeeID", "employees", { required: true, fill: { oldOfficeCode: "office.code" } }),
            ro("oldOfficeCode", "OldOfficeCode", { transient: true }),
            f.select("newOfficeId", "New Office", "offices", { required: true }),
            f.date("releaseDate", "Release Date", { required: true, default: "businessDate" }),
            f.date("joiningDate", "Joining Date", { required: true, default: "businessDate" }),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/transfers/disbursements",
    api: "disbursement-transfers",
    crumbs: ["DisbursementTransfer", "Index"],
    formOnly: true,
    list: { title: "Transfer Disbursement", columns: [] },
    form: {
      title: "Transfer Disbursement",
      columns: TWO_COLUMNS,
      sections: [
        {
          fields: [
            f.select("centerId", "Samity", "centers", { required: true, transient: true }),
            memberPicker("Member", { transient: true }),
          ],
        },
        {
          title: "Product",
          fields: [
            memberLoanField("loanId", "Product Code", {
              required: true,
              fill: { ...LOAN_INFO_FILL, duration: "duration", loanInstallment: "loanInstallment", interestInstallment: "scInstallment" },
            }),
            f.select("trProductId", "Tr. Product Code", "products?productType=loan", { required: true }),
            ro("info.loanTerm", "Loan Term", { transient: true }),
            f.select("purposeId", "Purpose", "purposes", { required: true }),
          ],
        },
        {
          title: "Transaction",
          fields: [
            ro("info.principalAmount", "Principal Loan", { transient: true }),
            ro("info.scTotal", "Interest Charge", { transient: true }),
            f.int("duration", "Duration", { required: true }),
            f.date("disburseDate", "Disburse Date", { required: true, default: "businessDate" }),
            f.money("loanInstallment", "Loan Installment", { required: true }),
            f.date("installmentStartDate", "Installment Start Date", { required: true }),
            f.money("interestInstallment", "Interest Installment", { required: true }),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/transfers/member-categories",
    api: "category-transfers",
    crumbs: ["CategoryTransfer", "Index"],
    list: {
      title: "Category Transfer",
      addLabel: "Add New",
      canEdit: false,
      columns: [
        c("office.code", "Office Code"),
        c("center.code", "Samity Code"),
        c("member", "Member Info", "text", { render: memberInfo }),
        c("product.code", "Product Code"),
        c("trProduct.code", "Tr Product"),
        c("memberCategory.code", "MemberCategory Code"),
        c("trMemberCategory.code", "TrMemberCategory Code"),
        c("savingBalance", "Saving Balance", "money"),
      ],
    },
    form: {
      title: "Category Transfer",
      columns: TWO_COLUMNS,
      sections: [
        {
          fields: [
            officeField("OfficeID", { required: true }),
            centerField("Samity ID", { required: true }),
            memberPicker("Member", { fill: { "current.memberCategory": "memberCategory.name" } }),
            ro("current.memberCategory", "MemberCategoryId", { transient: true }),
            f.select("trMemberCategoryId", "TrMemberCategoryID", "member-categories", { required: true }),
            {
              key: "productId",
              label: "ProductID",
              type: "select",
              required: true,
              dependsOn: "memberId",
              optionsFrom: {
                path: (v) => (v.memberId ? `members/${v.memberId}/summary` : null),
                map: (data) =>
                  (((data as Row).savingsAccounts ?? []) as SavingsSummary[]).map(
                    (s): Option => ({ value: s.product?.id ?? s.id, label: savingsLabel(s), row: s }),
                  ),
              },
              fill: { "current.savingBalance": "balance" },
            },
            f.select("trProductId", "TrProductID", "products?productType=savings", { required: true }),
            ro("current.savingBalance", "Saving Balance", { transient: true }),
          ],
        },
      ],
    },
  },
];

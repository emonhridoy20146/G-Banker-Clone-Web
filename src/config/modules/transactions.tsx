import { MemberImagesAside } from "@/components/pages/members/MemberFormParts";
import { CollectionSheet, loanSheet, monthlySavingsSheet, savingsInterestSheet, savingsSheet } from "@/components/pages/transactions/CollectionSheet";
import { EmploymentTable } from "@/components/pages/transactions/EmploymentTable";
import { LoanApprovalsPage } from "@/components/pages/transactions/LoanApprovalsPage";
import { LoanDisbursementsPage } from "@/components/pages/transactions/LoanDisbursementsPage";
import { LoanSavingCollectionsPage } from "@/components/pages/transactions/LoanSavingCollectionsPage";
import { PartialDisbursementsPage } from "@/components/pages/transactions/PartialDisbursementsPage";
import { AccountingCorrectionPage } from "@/components/pages/transactions/AccountingCorrectionPage";
import { ImmatureLtsPage } from "@/components/pages/transactions/ImmatureLtsPage";
import { MemberTransferPage } from "@/components/pages/transfers/MemberTransferPage";
import { WriteOffFinalPage } from "@/components/pages/transactions/WriteOffFinalPage";
import { formatMoney } from "@/lib/format";
import type { Row } from "@/lib/util";
import { c, centerField, f, isBank, officeField, opt, TRANS_TYPES } from "../helpers";
import type { ColumnDef, FieldDef, PageDef } from "../types";
import { memberForm } from "./members";
import { basicMemberColumns } from "./members";
import { MEMBER_FILTERS, memberListFilters } from "./memberShared";
import { LOAN_INFO_FILL, memberLoanField, memberPicker, memberSavingsField, ro, splitPayment } from "./txShared";

const memberInfo = (row: Row) => {
  const m = (row.member ?? {}) as Row;
  return `${m.code ?? ""} ${m.name ?? ""}`.trim();
};
const memberInfoCol = c("member", "Member Info", "text", { render: memberInfo });
const LOAN_FILTERS = [opt("memberCode", "Member Code"), opt("productCode", "Product Code"), opt("centerCode", "Samity Code")];

const sheet = (route: string, title: string, config: Parameters<typeof CollectionSheet>[0]["config"]): PageDef => ({
  kind: "custom",
  route,
  title,
  component: function Sheet() {
    return <CollectionSheet config={config} />;
  },
});

/* ---------- Loan Proposal ---------- */

const loanProposal: PageDef = {
  kind: "crud",
  route: "/transactions/loan-proposals",
  api: "loans",
  crumbs: ["LoanApproval", "Index"],
  list: {
    title: "Loan Proposal List",
    query: { status: "proposed" },
    filterBy: LOAN_FILTERS,
    columns: [
      c("loanNo", "Loan No"),
      c("office.code", "Office Code"),
      c("center.code", "Samity Code"),
      c("member.code", "Member Code"),
      c("product.code", "Product Code"),
      c("loanTerm", "LoanTerm"),
      c("purpose.code", "Purpose ID"),
      c("approveDate", "Approve Date", "date"),
      c("appliedAmount", "PrincipalLoan", "money"),
      c("scRate", "SC Rate"),
      c("loanInstallment", "Loan Inst.", "money"),
      c("scInstallment", "SC Inst.", "money"),
    ],
  },
  form: {
    title: "Add Loan Proposal",
    editTitle: "Edit Loan Proposal",
    columns: 2,
    aside: MemberImagesAside,
    sections: [
      {
        fields: [
          officeField("Office ID", { span: 12 }),
          centerField("Samity ID", { emptyLabel: "Select All", span: 12 }),
          memberPicker("Member", { span: 12 }),
          f.choice("frequencyMode", "Frequency Mode", [opt("D", "Daily"), opt("W", "Weekly"), opt("M", "Monthly")]),
          f.text("mainProductCode", "Product Main", { readOnly: true }),
          f.text("subMainCategory", "Sub Main Product", { readOnly: true }),
          f.select("productId", "Product ID", "products?productType=loan", {
            required: true,
            dependsOn: "frequencyMode",
            dependsParam: "paymentFrequency",
            fill: { mainProductCode: "mainProductCode", subMainCategory: "subMainCategory", duration: "duration", scRate: "scRate" },
          }),
          f.select("investorId", "InvestorID", "investors", { readOnly: true, default: 1 }),
          f.int("loanTerm", "Loan Term", { readOnly: true }),
          f.ac("purposeId", "Purpose", "purposes", { required: true }),
          f.choice("disbursementType", "Disbursement Type", [opt("full", "Once at a time"), opt("partial", "Partial")], { default: "full", emptyLabel: false }),
          f.money("appliedAmount", "Applied Amount(Principal Loan)", { required: true }),
          f.money("approvedAmount", "Approved Amount", { readOnly: true }),
          f.int("duration", "Duration", { readOnly: true }),
          f.text("coApplicantName", "CoApplicantName"),
          f.select("passbookRegisterId", "MemberPassBook No.", "passbook-registers", { dependsOn: "memberId" }),
          f.money("loanInstallment", "Loan Installment", { readOnly: true }),
          f.money("scInstallment", "SC Installment", { readOnly: true }),
          f.choice("transType", "TransType", TRANS_TYPES, { default: "cash", emptyLabel: false }),
        ],
      },
      {
        title: "Security Info",
        columns: 3,
        fields: [
          f.text("bankName", "Bank Name", { enabledWhen: isBank }),
          f.text("bankBranch", "Branch Name", { enabledWhen: isBank }),
          f.text("chequeNo", "Check No", { enabledWhen: isBank }),
        ],
      },
    ],
    effects: [
      {
        deps: ["productId", "appliedAmount", "memberId"],
        path: "loans/calculate",
        method: "POST",
        params: (v) => (v.productId && v.appliedAmount ? { productId: v.productId as number, amount: v.appliedAmount as string, memberId: v.memberId as number } : null),
        apply: (data) => {
          const d = (data ?? {}) as Row;
          return { loanInstallment: d.loanInstallment ?? null, scInstallment: d.scInstallment ?? null, duration: d.duration ?? null, loanTerm: d.loanTerm ?? null };
        },
      },
    ],
    extra: EmploymentTable,
    extraKeys: ["employment"],
  },
};

/* ---------- special collections ---------- */

const loanInfoFields: FieldDef[] = [
  ro("info.principalAmount", "PrincipalLoan"),
  ro("info.principalPaid", "LoanRepaid"),
  ro("info.scTotal", "Cumm.SC Charge"),
  ro("info.scPaid", "Cumm.SC Paid"),
  ro("info.principalBalance", "LoanBal"),
  ro("info.scBalance", "SerBal"),
];

const specialLoanColumns: ColumnDef[] = [
  c("office.code", "Office Code"),
  c("center.code", "Samity Code"),
  memberInfoCol,
  c("product.code", "Product Code"),
  c("loanTerm", "LoanTerm"),
  c("trxType", "TrxType"),
  c("totalPaid", "Total Paid", "money"),
  c("loanPaid", "Loan Paid", "money"),
  c("scPaid", "SC Paid", "money"),
];

const specialLoanForm = (rebate: boolean) => ({
  title: rebate ? "Add Special Loan Collection Rebate And Transfer" : "Add SpecialLoanCollection",
  saveLabel: "Create",
  columns: 3 as const,
  sections: [
    {
      columns: 2 as const,
      fields: [
        officeField("OfficeID", { span: 8 }),
        centerField("Samity ID", { span: 8 }),
        memberPicker("Member", { span: 8 }),
        memberLoanField("loanId", "ProductID", { required: true, fill: LOAN_INFO_FILL, span: 8 }),
      ],
    },
    {
      fields: [
        ro("info.loanTerm", "LoanTerm"),
        rebate
          ? f.choice("trxType", "TrxType", [opt("rebate", "Rebate"), opt("transfer", "Transfer")], { default: "rebate", emptyLabel: false })
          : f.choice("trxType", "TrxType", TRANS_TYPES, { default: "cash", emptyLabel: false }),
        f.money("totalPaid", "TotalPaid", { required: true }),
        ro("loanPaidPreview", "LoanPaid", { compute: (v: Row) => formatMoney(splitPayment(v).loan) }),
        ro("scPaidPreview", "SC Paid", { compute: (v: Row) => formatMoney(splitPayment(v).sc) }),
        ...(rebate
          ? []
          : [
              f.select("bankAccountId", "BankName", "acc-charts?isBank=true", { enabledWhen: (v: Row) => v.trxType === "bank" }),
              f.text("chequeNo", "ChequeNo", { enabledWhen: (v: Row) => v.trxType === "bank" }),
            ]),
        ...loanInfoFields,
        ...(rebate ? [] : [ro("info.fine", "Fine"), ro("info.installmentNo", "InstallmentNo")]),
      ],
    },
  ],
  aside: MemberImagesAside,
});

/* ---------- corrections: "Transfer From" → "Transfer To" ---------- */

const fromTo = (side: "from" | "to", centerLabel = "Select Center"): FieldDef[] => [
  f.select(`${side}.centerId`, centerLabel, "centers", { transient: true }),
  f.ac(`${side}.memberId`, "Member", "members/search", { dependsOn: `${side}.centerId`, transient: true }),
];

const loanCorrection: PageDef = {
  kind: "crud",
  route: "/transactions/corrections/loan-installments",
  api: "corrections/loan-installments",
  crumbs: ["LoanInstallmentCorrection", "Index"],
  list: {
    title: "Loan Installment Correction List",
    canDelete: false,
    canEdit: false,
    addLabel: "Add New",
    columns: [
      c("createdAt", "Correction Date", "date"),
      c("from.member.code", "Member Code"),
      c("from.product.code", "Product Code"),
      c("errorDate", "Error Date", "date"),
      c("to.member.code", "New Member Code"),
      c("to.product.code", "New Product Code"),
      c("to.loanInstallment", "Loan Installment", "money"),
      c("to.intInstallment", "Int Installment", "money"),
    ],
  },
  form: {
    title: "Loan Installment Correction",
    columns: 2,
    sections: [
      { columns: 2, fields: [f.select("from.centerId", "Select Center", "centers", { transient: true })] },
      {
        title: "Transfer From",
        fields: [
          f.ac("from.memberId", "Member", "members/search", { dependsOn: "from.centerId", transient: true }),
          memberLoanField("from.loanId", "Select Product", { required: true, fill: { "from.loanTerm": "loanTerm" } }, "from.memberId"),
          ro("from.loanTerm", "Select LoanTerm"),
          f.date("from.errorDate", "Error Date", { default: "businessDate", required: true }),
          ro("from.loanInstallment", "Loan Installment"),
          ro("from.intInstallment", "Int Installment"),
        ],
      },
      {
        title: "Transfer To",
        fields: [
          ...fromTo("to"),
          memberLoanField("to.loanId", "Select Product", { required: true, fill: { "to.loanTerm": "loanTerm" } }, "to.memberId"),
          ro("to.loanTerm", "Select LoanTerm"),
          f.money("to.loanInstallment", "Loan Installment", { required: true }),
          f.money("to.intInstallment", "Int Installment", { required: true }),
        ],
      },
    ],
    effects: [
      {
        deps: ["from.loanId", "from.errorDate"],
        path: "corrections/loan-installments/source",
        params: (v) => {
          const from = (v.from ?? {}) as Row;
          return from.loanId && from.errorDate ? { loanId: from.loanId as number, errorDate: from.errorDate as string } : null;
        },
        apply: (data, v) => {
          const d = (data ?? {}) as Row;
          return { from: { ...((v.from ?? {}) as Row), loanInstallment: d.loanInstallment ?? null, intInstallment: d.intInstallment ?? null } };
        },
      },
    ],
  },
};

const savingsCorrection: PageDef = {
  kind: "crud",
  route: "/transactions/corrections/savings-installments",
  api: "corrections/savings-installments",
  crumbs: ["SavingInstallmentCorrection", "Index"],
  list: {
    title: "Saving Deposit & Withdrawal Correction List",
    canDelete: false,
    canEdit: false,
    columns: [
      c("createdAt", "Correction Date", "date"),
      c("from.member.code", "Member Code"),
      c("from.product.code", "Product Code"),
      c("errorDate", "Error Date", "date"),
      c("to.member.code", "New Member Code"),
      c("to.deposit", "Deposit Amount", "money"),
      c("to.withdrawal", "Withdrawal Amount", "money"),
    ],
  },
  form: {
    title: "Saving Deposit & Withdrawal Correction",
    columns: 2,
    sections: [
      { columns: 2, fields: [f.select("from.centerId", "Select Center", "centers", { transient: true })] },
      {
        title: "Transfer From",
        fields: [
          f.ac("from.memberId", "Member", "members/search", { dependsOn: "from.centerId", transient: true }),
          memberSavingsField("from.savingsAccountId", "Select Product", { required: true, fill: { "from.accountNo": "accountNo" } }, "from.memberId"),
          ro("from.accountNo", "Select No of Account"),
          f.date("from.errorDate", "Error Date", { default: "businessDate", required: true }),
          ro("from.deposit", "Deposit Amount"),
          ro("from.withdrawal", "Withdrawal Amount"),
        ],
      },
      {
        title: "Transfer To",
        fields: [
          ...fromTo("to"),
          memberSavingsField("to.savingsAccountId", "Select Product", { required: true, fill: { "to.accountNo": "accountNo" } }, "to.memberId"),
          ro("to.accountNo", "Select No of Account"),
          f.money("to.deposit", "Deposit Amount", { required: true }),
          f.money("to.withdrawal", "Withdrawal Amount", { required: true }),
        ],
      },
    ],
    effects: [
      {
        deps: ["from.savingsAccountId", "from.errorDate"],
        path: "corrections/savings-installments/source",
        params: (v) => {
          const from = (v.from ?? {}) as Row;
          return from.savingsAccountId && from.errorDate ? { savingsAccountId: from.savingsAccountId as number, errorDate: from.errorDate as string } : null;
        },
        apply: (data, v) => {
          const d = (data ?? {}) as Row;
          return { from: { ...((v.from ?? {}) as Row), deposit: d.deposit ?? null, withdrawal: d.withdrawal ?? null } };
        },
      },
    ],
  },
};

const disburseCorrection: PageDef = {
  kind: "crud",
  route: "/transactions/corrections/disbursements",
  api: "corrections/disbursements",
  crumbs: ["DisbursementCorrection", "Index"],
  list: {
    title: "Disbursement Correction List",
    canDelete: false,
    canEdit: false,
    columns: [
      c("disburseDate", "Disbursement Date", "date"),
      c("member.code", "Member Code"),
      c("product.code", "Product Code"),
      c("loanTerm", "Loan term"),
      c("principalAmount", "Disburse Amount", "money"),
      c("principalPaid", "Loan repaid", "money"),
    ],
  },
  form: {
    title: "Disbursement Correction",
    columns: 2,
    sections: [
      {
        title: "Transfer From",
        fields: [
          ...fromTo("from"),
          memberLoanField(
            "from.loanId",
            "Select Product",
            { required: true, fill: { "from.loanTerm": "loanTerm", "from.principalAmount": "principalAmount", "from.principalPaid": "principalPaid" } },
            "from.memberId",
          ),
          ro("from.loanTerm", "Select LoanTerm"),
          f.date("from.errorDate", "Error Date", { default: "businessDate", required: true }),
          ro("from.principalAmount", "Disburse Amount"),
          ro("from.principalPaid", "Loan Repaid"),
        ],
      },
      {
        title: "Transfer To",
        fields: [
          f.select("to.centerId", "Select Center", "centers", { transient: true }),
          f.ac("to.memberId", "Member", "members/search", { dependsOn: "to.centerId", required: true }),
          f.select("to.productId", "Select Product", "products?productType=loan", { required: true }),
        ],
      },
    ],
  },
};

const savingSummaryCorrection: PageDef = {
  kind: "crud",
  route: "/transactions/corrections/savings-accounts",
  api: "corrections/savings-accounts",
  crumbs: ["SavingSummaryCorrection", "Index"],
  list: {
    title: "Saving Summary Correction List",
    canDelete: false,
    canEdit: false,
    columns: [
      c("createdAt", "Correction Date", "date"),
      c("from.member.code", "Member Code"),
      c("from.product.code", "Product Code"),
      c("from.accountNo", "NoOfAccount"),
      c("to.member.code", "New Member Code"),
      c("to.product.code", "New Product Code"),
    ],
  },
  form: {
    title: "SavingAccount Correction",
    columns: 2,
    sections: [
      {
        title: "Transfer From",
        fields: [
          ...fromTo("from"),
          memberSavingsField(
            "from.savingsAccountId",
            "Select Product",
            { required: true, fill: { "from.accountNo": "accountNo", "from.openingDate": "openingDate" } },
            "from.memberId",
          ),
          ro("from.accountNo", "Select NoOfAccount"),
          ro("from.openingDate", "Opening Date"),
        ],
      },
      {
        title: "Transfer To",
        fields: [
          f.select("to.centerId", "Select Center", "centers", { transient: true }),
          f.ac("to.memberId", "Member", "members/search", { dependsOn: "to.centerId", required: true }),
          f.select("to.productId", "Select Product", "products?productType=savings", { required: true }),
        ],
      },
    ],
  },
};

/* ---------- module ---------- */

export const transactionsPages: PageDef[] = [
  loanProposal,
  { kind: "custom", route: "/transactions/loan-approvals", title: "Loan Proposals for Approval", component: LoanApprovalsPage },
  { kind: "custom", route: "/transactions/loan-disbursements", title: "Loan Disbursement List", component: LoanDisbursementsPage },
  { kind: "custom", route: "/transactions/partial-disbursements", title: "Partial Disbursements", component: PartialDisbursementsPage },

  sheet("/transactions/loan-collections", "Loan Collection", loanSheet),
  { kind: "custom", route: "/transactions/collections", title: "Collections", component: LoanSavingCollectionsPage },
  {
    kind: "crud",
    route: "/transactions/special-loan-collections",
    api: "special-loan-collections",
    crumbs: ["SpecialLoanCollection", "Index"],
    list: {
      title: "Special Loan Collection List",
      canEdit: false,
      filterBy: LOAN_FILTERS,
      columns: specialLoanColumns,
      reportButtons: [{ label: "Collection Info", report: "daily-loan-collection" }],
    },
    form: specialLoanForm(false),
  },
  {
    kind: "crud",
    route: "/transactions/special-loan-rebates",
    api: "special-loan-collections?kind=rebate",
    crumbs: ["SpecialLoanCollectionRebateTransfer", "Index"],
    list: { title: "Special Loan Collection List(Transfer And Rebate)", canEdit: false, filterBy: LOAN_FILTERS, columns: specialLoanColumns },
    form: { ...specialLoanForm(true), toBody: (b: Row) => ({ ...b, kind: "rebate" }) },
  },
  sheet("/transactions/savings-collections", "Savings Collection", savingsSheet),
  sheet("/transactions/monthly-savings-collections", "Monthly Savings Collection", monthlySavingsSheet),
  {
    kind: "crud",
    route: "/transactions/special-savings-collections",
    api: "special-savings-collections",
    crumbs: ["SpecialSavingCollection", "Index"],
    list: {
      title: "Special Savings Collection List",
      canEdit: false,
      filterBy: LOAN_FILTERS,
      columns: [
        c("office.code", "Office Code"),
        c("center.code", "Samity Code"),
        memberInfoCol,
        c("product.code", "Product Code"),
        c("accountNo", "Account No."),
        c("transType", "TransType"),
        c("savingInstallment", "Saving Installment", "money"),
        c("withdrawal", "Withdrawal", "money"),
        c("penalty", "Penalty", "money"),
        c("monthlyInterest", "MonthlyInterest", "money"),
        c("balance", "Balance", "money"),
      ],
      reportButtons: [
        { label: "Collection Info", report: "daily-saving-collection" },
        { label: "Withdrawal Info", report: "savings-withdrawal-member-samity-wise" },
      ],
    },
    form: {
      title: "Add SpecialSavingsCollection",
      saveLabel: "Create",
      columns: 2,
      aside: MemberImagesAside,
      sections: [
        {
          fields: [
            officeField("OfficeID"),
            centerField("Samity ID"),
            memberPicker("Member"),
            memberSavingsField("savingsAccountId", "ProductID", {
              required: true,
              fill: { "info.accountNo": "accountNo", "info.balance": "balance", "info.savingsInstallment": "savingsInstallment" },
            }),
            ro("info.accountNo", "NoOfAccount"),
            f.money("savingInstallment", "SavingInstallment", { default: "0" }),
            f.money("withdrawal", "Withdrawal", { default: "0" }),
            f.money("penalty", "Penalty", { default: "0" }),
            ro("info.balance", "Balance"),
            ro("info.savingsInstallment", "SavingInstallment(Scheme)"),
            f.choice("transType", "TransType", TRANS_TYPES, { default: "cash", emptyLabel: false }),
            f.select("bankAccountId", "BankName", "acc-charts?isBank=true", { enabledWhen: isBank }),
            f.text("chequeNo", "ChequeNo", { enabledWhen: isBank }),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/transactions/miscellaneous",
    api: "miscellaneous-entries",
    crumbs: ["Miscellaneous", "Index"],
    list: {
      title: "Miscellaneous Entry List",
      columns: [
        c("office.code", "Office Code"),
        c("member.name", "Member Name"),
        c("center.code", "Samity Code"),
        c("product.code", "Product Code"),
        c("entryDate", "Entry Date", "date"),
        c("amount", "Amount", "money"),
      ],
    },
    form: {
      title: "Add Miscellaneous",
      columns: 2,
      sections: [
        {
          fields: [
            officeField("Office ID"),
            centerField("Samity ID"),
            f.ac("memberId", "Member", "members/search", { dependsOn: "centerId", required: true }),
            f.select("productId", "Product ID", "products", { required: true }),
            f.money("amount", "Amount", { required: true }),
            f.text("remarks", "Remarks"),
          ],
        },
      ],
    },
  },

  loanCorrection,
  {
    kind: "custom",
    route: "/transactions/corrections/member-transfer",
    title: "Member Transfer(Selected Office)",
    component: function SelectedOfficeTransfer() {
      return <MemberTransferPage route="/transactions/corrections/member-transfer" title="Member Transfer(Selected Office)" crumbs={["MemberTransfer", "SelectedOffice"]} selectedOffice />;
    },
  },
  savingsCorrection,
  {
    kind: "crud",
    route: "/transactions/write-offs",
    api: "write-offs",
    crumbs: ["WriteOffDeclaration", "Index"],
    list: {
      title: "WriteOff History",
      canEdit: false,
      filters: [f.date("dateFrom", "DateFrom")],
      columns: [
        c("center.code", "Samity Code"),
        c("member.code", "Member Code"),
        c("member.name", "Member Name"),
        c("product.code", "Product Code"),
        c("loanTerm", "Loan Term"),
        c("principalAmount", "Principal Loan", "money"),
        c("principalPaid", "Loan Paid", "money"),
        c("principalBalance", "Loan Balance", "money"),
        c("scTotal", "Int. Charge", "money"),
        c("scPaid", "Int. Paid", "money"),
        c("scBalance", "Interest Balance", "money"),
        c("disburseDate", "Disburse Date", "date"),
      ],
    },
    form: {
      title: "Create WriteOffDeclaration",
      columns: 3,
      sections: [
        {
          columns: 2,
          fields: [officeField("Office"), centerField("Samity"), f.ac("memberId", "Member", "members/search", { dependsOn: "centerId", required: true }), memberLoanField("loanId", "Product", { required: true, fill: LOAN_INFO_FILL })],
        },
        {
          fields: [
            ro("info.loanTerm", "Loan Term"),
            ro("info.disburseDate", "Disburse Date"),
            ro("info.duration", "Duration"),
            ro("info.principalAmount", "Principal Loan"),
            ro("info.principalPaid", "Loan Repaid"),
            ro("info.scTotal", "Interest Charge"),
            ro("info.scPaid", "Interest Paid"),
            ro("info.principalBalance", "WriteOff Loan"),
            ro("info.scBalance", "WriteOff Interest"),
          ],
        },
      ],
    },
  },
  { kind: "custom", route: "/transactions/write-offs-final", title: "Final Approved", component: WriteOffFinalPage },
  {
    kind: "crud",
    route: "/transactions/account-closes",
    api: "account-closes",
    crumbs: ["CloseAccount", "Index"],
    list: {
      title: "Close Account",
      canEdit: false,
      canDelete: false,
      columns: [c("office.code", "Office Code"), c("center.code", "Samity Code"), memberInfoCol, c("product.code", "Product Code"), c("accountNo", "Account No."), c("balance", "Balance", "money")],
    },
    form: {
      title: "Close Account",
      columns: 2,
      sections: [
        {
          fields: [
            officeField("OfficeID"),
            centerField("CenterID"),
            f.ac("memberId", "Member", "members/search", { dependsOn: "centerId", required: true }),
            memberSavingsField("savingsAccountId", "ProductID", { required: true, fill: { "info.accountNo": "accountNo", "info.balance": "balance" } }),
            ro("info.accountNo", "NoOfAccount"),
            f.date("transactionDate", "TransactionDate", { default: "businessDate", readOnly: true }),
            ro("info.balance", "Balance"),
          ],
        },
      ],
    },
  },
  { kind: "custom", route: "/transactions/immature-lts", title: "Immature LTS", component: ImmatureLtsPage },
  {
    kind: "crud",
    route: "/transactions/expire-infos",
    api: "expire-infos",
    crumbs: ["ExpireInfo", "Index"],
    list: {
      title: "ExpireInfo List",
      filterBy: [opt("memberCode", "Member Code"), opt("expiryName", "Expiry Name")],
      columns: [
        c("office.code", "Office Code"),
        c("center.code", "Samity Code"),
        c("member.code", "Member Code"),
        c("member.name", "Member Name"),
        c("expiryName", "Expiry Name"),
        c("relation", "Relation"),
        c("expireDate", "Expire Date", "date"),
        c("causeOfDeath", "Cause Of Death"),
        c("deathType", "Type Of Death"),
      ],
    },
    form: {
      title: "Add Expire Info",
      columns: 2,
      sections: [
        {
          fields: [
            f.select("centerId", "Samity ID", "centers"),
            f.ac("memberId", "Member", "members/search", { dependsOn: "centerId", required: true }),
            f.select("deathType", "Type Of Death", "lookups/death-type", { required: true }),
            f.select("productId", "Product", "products?productType=loan"),
            f.select("relation", "Relation", "lookups/relation"),
            f.text("expiryName", "ExpiryName"),
            f.date("expireDate", "ExpireDate", { default: "businessDate" }),
            f.text("causeOfDeath", "Cause Of Death"),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/transactions/savings-interest-updates",
    api: "savings-interest-updates",
    crumbs: ["SavingsInterestUpdate", "Index"],
    list: {
      title: "SavingsInterestUpdate List",
      canEdit: false,
      columns: [
        c("office.code", "Office Code"),
        c("center.code", "Samity Code"),
        memberInfoCol,
        c("product.code", "Product Code"),
        c("accountNo", "Account No"),
        c("transType", "TransType"),
        c("savingInstallment", "Saving Installment", "money"),
        c("withdrawal", "Withdrawal", "money"),
        c("penalty", "Penalty", "money"),
        c("monthlyInterest", "Monthly Interest", "money"),
      ],
    },
    form: {
      title: "Add SavingsInterestUpdate",
      columns: 2,
      sections: [
        {
          fields: [
            officeField("OfficeID"),
            centerField("Samity ID"),
            f.ac("memberId", "Member", "members/search", { dependsOn: "centerId", required: true }),
            memberSavingsField("savingsAccountId", "ProductID", { required: true, fill: { "info.accountNo": "accountNo", "info.savingsInstallment": "savingsInstallment" } }),
            f.choice("transType", "TransType", [opt("transfer", "Transfer"), opt("cash", "Cash")], { default: "transfer", emptyLabel: false }),
            ro("info.accountNo", "NoOfAccount"),
            ro("info.savingsInstallment", "SavingInstallment"),
            ro("info.withdrawal", "Withdrawal"),
            f.money("monthlyInterest", "MonthlyInterest", { required: true }),
          ],
        },
      ],
    },
  },
  disburseCorrection,
  sheet("/transactions/savings-interest-sheet", "Savings Bank Interest (New)", savingsInterestSheet),
  {
    kind: "custom",
    route: "/transactions/corrections/accounting",
    title: "Account Code Correction List",
    component: function AccountingCorrection() {
      return <AccountingCorrectionPage mode="edit" />;
    },
  },
  {
    kind: "crud",
    route: "/transactions/corrections/members",
    api: "members",
    crumbs: ["Member", "MemberCorrection"],
    list: {
      title: "Member List",
      filters: memberListFilters,
      filterBy: MEMBER_FILTERS,
      addLabel: false,
      canDelete: false,
      pageSize: 20,
      columns: basicMemberColumns,
    },
    form: memberForm(true),
  },
  savingSummaryCorrection,
  {
    kind: "custom",
    route: "/transactions/corrections/accounting-add",
    title: "Account Code Correction List",
    component: function AccountingCorrectionAdd() {
      return <AccountingCorrectionPage mode="add" />;
    },
  },
];

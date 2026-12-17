import { BatchPostingPage } from "@/components/pages/accounts/BatchPostingPage";
import { ReconcilePage } from "@/components/pages/accounts/ReconcilePage";
import { cleanVoucherLines, VoucherLines, voucherProblem } from "@/components/pages/accounts/VoucherLines";
import type { Row } from "@/lib/util";
import { c, f, opt } from "../helpers";
import type { PageDef } from "../types";

const OFFICE_LEVELS = [opt("branch", "Branch Office"), opt("area", "Area Office"), opt("zone", "Zone Office"), opt("head", "Head Office")];
const MODULES = [opt("accounting", "Accounting"), opt("loan", "Loan"), opt("savings", "Savings")];
const CATEGORIES = [opt("asset", "Asset"), opt("liability", "Liability"), opt("income", "Income"), opt("expenditure", "Expenditure")];
const NATURES = [opt("debit", "Debit"), opt("credit", "Credit")];
const VOUCHER_TYPES = [opt("cash", "Cash"), opt("bank", "Bank"), opt("journal", "Journal")];
const TWO_COLUMNS = 2;
/** Field spans are twelfths of the row. */
const FULL_ROW = 12;

/** Level of the new account: one below its parent (preview only; the server decides). */
const parentLevel = (row: Row | undefined) => Number(row?.level ?? 0);

/** Accounts › Account Entries. Account Reports are served by the report engine. */
export const accountsPages: PageDef[] = [
  {
    kind: "crud",
    route: "/accounts/chart",
    api: "acc-charts",
    crumbs: ["AccChart", "Index"],
    list: {
      title: "Account Code List",
      filterBy: [opt("code", "Code"), opt("name", "Acc Name")],
      columns: [
        c("sl", "SL", "sl"),
        c("code", "Code"),
        c("name", "Acc Name"),
        c("level", "Level"),
        c("first.code", "First"),
        c("second.code", "Second"),
        c("third.code", "Third"),
        c("fourth.code", "Fourth"),
        c("fifth.code", "Fifth"),
        c("isTransaction", "Transaction", "text", { render: (r) => (r.isTransaction ? "Active" : "In Active") }),
        c("officeLevel", "Office"),
        c("module", "Module"),
        c("note.name", "Note"),
      ],
    },
    form: {
      title: "Account Code Create",
      columns: TWO_COLUMNS,
      sections: [
        {
          fields: [
            f.ac("parentId", "Parent Code", "acc-charts/search", {
              placeholder: "Type parent code or name",
              fill: { "preview.parentLevel": "level", code: "code" },
              lockedOnEdit: true,
            }),
            f.text("code", "New Code", { required: true }),
            f.text("name", "Account Head", { required: true }),
            {
              key: "preview.level",
              label: "Level",
              type: "text",
              readOnly: true,
              transient: true,
              compute: (v: Row) => String(parentLevel(v.preview as Row | undefined) + 1),
            },
            f.bool("isTransaction", "Is Transaction", { default: true }),
            f.choice("nature", "Nature", NATURES),
            f.choice("module", "Module", MODULES, { default: "accounting" }),
            f.choice("officeLevel", "Office Level", OFFICE_LEVELS, { default: "branch" }),
            f.choice("category", "Category", CATEGORIES, { required: true }),
            f.select("noteId", "Note", "acc-notes"),
            f.bool("isCash", "Cash Account"),
            f.bool("isBank", "Bank Account"),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/accounts/vouchers",
    api: "vouchers",
    crumbs: ["Voucher", "Index"],
    list: {
      title: "Voucher List",
      filterBy: [opt("voucherNo", "Voucher No"), opt("description", "Description")],
      columns: [
        c("voucherNo", "Voucher No"),
        c("trxDate", "Trx Date", "date"),
        c("transactionType", "Type"),
        c("description", "Description"),
        c("reference", "Reference"),
        c("debit", "Debit", "money"),
        c("credit", "Credit", "money"),
        c("isAuto", "Auto Voucher", "bool"),
      ],
    },
    form: {
      title: "Voucher Create",
      columns: TWO_COLUMNS,
      sections: [
        {
          fields: [
            f.date("trxDate", "Transaction Date", { readOnly: true, default: "businessDate" }),
            f.choice("transactionType", "Transactoin Type", VOUCHER_TYPES, { required: true, default: "cash" }),
            f.select("bankAccountId", "Bank Account", "acc-charts?isBank=true", {
              enabledWhen: (v: Row) => v.transactionType === "bank",
              required: true,
              visibleWhen: (v: Row) => v.transactionType === "bank",
            }),
            f.text("reference", "Reference"),
            f.area("description", "Description", { required: true, span: FULL_ROW }),
          ],
        },
      ],
      extra: VoucherLines,
      extraKeys: ["lines"],
      check: voucherProblem,
      toBody: cleanVoucherLines,
    },
  },
  { kind: "custom", route: "/accounts/reconcile", title: "Reconcile Entries", component: ReconcilePage },
  {
    kind: "crud",
    route: "/accounts/budgets",
    api: "budgets",
    crumbs: ["Budget", "Index"],
    list: {
      title: "Budget List",
      columns: [c("sl", "SL", "sl"), c("budgetYear", "Year"), c("account.code", "Account Code"), c("amount", "Amount", "money")],
    },
    form: {
      title: "Budget Create",
      saveLabel: "Create",
      columns: 1,
      layout: "horizontal",
      sections: [
        {
          fields: [
            f.radio("budgetType", "Budget Type", [opt("financial", "Financial"), opt("program", "Program")], { default: "financial" }),
            f.int("budgetYear", "Budget Year", { required: true }),
            f.date("budgetDate", "Date", { default: "businessDate" }),
            f.ac("accountId", "Account Code", "acc-charts/search", { required: true, placeholder: "Type account code or name" }),
            f.money("amount", "Amount", { required: true }),
          ],
        },
      ],
    },
  },
  { kind: "custom", route: "/accounts/batch-posting", title: "BatchPosting", component: BatchPostingPage },
  {
    kind: "crud",
    route: "/accounts/notes",
    api: "acc-notes",
    crumbs: ["AccNote", "Index"],
    list: {
      title: "Account Note List",
      columns: [c("sl", "SL", "sl"), c("noteNo", "Note No"), c("name", "Note Name"), c("isActive", "Is Active", "bool")],
    },
    form: {
      title: "Account Note Create",
      saveLabel: "Create",
      columns: 1,
      layout: "horizontal",
      sections: [{ fields: [f.text("noteNo", "Note No", { required: true }), f.text("name", "Note Name", { required: true }), f.bool("isActive", "Is Active", { editOnly: true })] }],
    },
  },
  {
    kind: "crud",
    route: "/accounts/budget-particulars",
    api: "budget-particulars",
    crumbs: ["BudgetParticular", "Index"],
    list: { title: "Budget Particular List", columns: [c("name", "Particular Name")] },
    form: { title: "Particular Create", columns: 1, layout: "horizontal", sections: [{ fields: [f.text("name", "Particular Name", { required: true })] }] },
  },
  {
    kind: "crud",
    route: "/accounts/target-achievements",
    api: "target-achievements",
    crumbs: ["TargetAchievement", "Index"],
    list: {
      title: "Target Achievement List",
      columns: [
        c("particular.name", "ParticularName"),
        c("targetCurrentYear", "TargetCurrentYear", "money"),
        c("target", "Target", "money"),
        c("date", "Date", "date"),
        c("product.name", "Product Name"),
      ],
    },
    form: {
      title: "Target Achievement Create",
      columns: TWO_COLUMNS,
      sections: [
        {
          fields: [
            f.select("particularId", "Particular Name", "budget-particulars", { required: true }),
            f.money("targetCurrentYear", "Target Current Year"),
            f.money("target", "Target", { required: true }),
            f.date("date", "Date", { default: "businessDate" }),
            f.select("productId", "Product", "products"),
          ],
        },
      ],
    },
  },
];

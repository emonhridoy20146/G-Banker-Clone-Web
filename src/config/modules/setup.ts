import { c, f, opt } from "../helpers";
import type { PageDef } from "../types";

export const setupPages: PageDef[] = [
  {
    kind: "crud",
    route: "/setup/products",
    api: "products",
    crumbs: ["Product", "Index"],
    list: {
      title: "Product List",
      filterBy: [opt("code", "Product Code"), opt("name", "Name")],
      columns: [
        c("code", "Product Code"),
        c("name", "Name"),
        c("scRate", "Interest Rate"),
        c("duration", "Duration"),
        c("mainProductCode", "Main ProductCode"),
        c("loanInstallmentFactor", "Loan Inst."),
        c("scInstallmentFactor", "Interest Inst."),
        c("savingsInstallment", "Savings Inst."),
        c("minLimit", "Min. Limit"),
        c("maxLimit", "Max. Limit"),
        c("scCalcMethod", "Int.Calc Method"),
        c("paymentFrequency", "Payment Frequency"),
      ],
      reportButtons: [{ label: "Product Info", report: "product-list" }],
    },
    form: {
      title: "Product Create",
      columns: 3,
      sections: [
        {
          fields: [
            f.text("code", "Product Code", { required: true, span: 12 }),
            f.text("name", "Product Name", { required: true, span: 6 }),
            f.text("fullName", "Product Full Name", { span: 6 }),
            f.text("shortName", "Product Short Name", { span: 6 }),
            f.text("nameBn", "Product Name(Unicode)", { span: 6 }),
            f.choice("productType", "Product Type", [opt("loan", "Loan"), opt("savings", "Savings")], { default: "loan", emptyLabel: false }),
            f.decimal("scRate", "SC Rate"),
            f.int("duration", "Duration"),
            f.text("mainProductCode", "MainProductCode", { span: 6 }),
            f.text("mainItemName", "MainItemName", { span: 6 }),
            f.decimal("loanInstallmentFactor", "Loan Installment"),
            f.decimal("scInstallmentFactor", "SC Installment"),
            f.money("savingsInstallment", "Savings Installment", { default: "0.00" }),
            f.money("minLimit", "Min Limit"),
            f.money("maxLimit", "Max Limit"),
            f.choice("scCalcMethod", "SC Calculation Method", [opt("D", "Declined"), opt("F", "Flat")], { default: "D", emptyLabel: false }),
            f.choice("paymentFrequency", "Payment Frequency", [opt("W", "Weekly"), opt("M", "Monthly"), opt("D", "Daily")], {
              default: "W",
              emptyLabel: false,
            }),
            f.text("insuranceItemCode", "Insurance ItemCode"),
            f.decimal("insuranceItemRate", "Insurance ItemRate", { default: "0.00" }),
            f.int("gracePeriod", "Grace Period", { default: 0 }),
            f.text("subMainCategory", "Sub Main Category"),
            f.decimal("lateFeePercentage", "Late Fee Percentage", { default: "0.00" }),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/setup/investors",
    api: "investors",
    crumbs: ["Investor", "Index"],
    list: { title: "Investor List", columns: [c("code", "Investor Code"), c("name", "Investor Name")] },
    form: {
      title: "Investor Create",
      columns: 2,
      sections: [{ columns: 1, fields: [f.text("code", "Investor Code", { required: true, span: 6 }), f.text("name", "Investor", { required: true, span: 6 })] }],
    },
  },
  {
    kind: "crud",
    route: "/setup/purposes",
    api: "purposes",
    crumbs: ["Purpose", "Index"],
    list: {
      title: "Purpose List",
      filterBy: [opt("code", "Purpose Code"), opt("name", "Purpose Name")],
      columns: [c("code", "Purpose Code"), c("name", "Purpose Name")],
    },
    form: {
      title: "Add Purpose",
      columns: 2,
      sections: [
        {
          fields: [
            f.text("code", "Purpose Code", { required: true }),
            f.text("name", "Purpose Name", { required: true }),
            f.text("mainSector", "Main Sector"),
            f.text("mainSectorName", "Main Sector Name"),
            f.text("subSector", "Sub Sector"),
            f.text("subSectorName", "Sub Sector Name"),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/setup/holidays",
    api: "holidays",
    crumbs: ["Holiday", "Index"],
    list: {
      title: "Holiday List(All Branch)",
      canEdit: false,
      columns: [
        c("holidayDate", "Holiday Date", "date"),
        c("holidayType", "Type"),
        c("description", "Description"),
        c("office", "Office", "text", { render: (row) => (row.office ? String((row.office as { name?: string }).name ?? "") : "All Branch") }),
      ],
    },
    form: {
      title: "Specific Holiday Create(All Branch)",
      columns: 2,
      sections: [
        {
          columns: 1,
          fields: [
            f.select("holidayType", "Holiday Type", "lookups/holiday-type", { span: 6 }),
            f.date("holidayDate", "Business Date", { required: true, default: "businessDate", span: 6 }),
            f.text("description", "Description", { span: 6 }),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/setup/holidays-office",
    api: "holidays",
    crumbs: ["Holiday", "Office"],
    list: {
      title: "Holiday List",
      canEdit: false,
      filters: [f.select("officeId", "Office", "offices", { default: "currentOffice", emptyLabel: "View All" })],
      columns: [
        c("holidayDate", "Holiday Date", "date"),
        c("holidayType", "Type"),
        c("description", "Description"),
        c("office", "Office", "text", { render: (row) => (row.office ? String((row.office as { name?: string }).name ?? "") : "All Branch") }),
      ],
    },
    form: {
      title: "Specific Holiday Create",
      columns: 2,
      sections: [
        {
          columns: 1,
          fields: [
            f.select("officeId", "Office", "offices", { required: true, default: "currentOffice", span: 6 }),
            f.select("holidayType", "Holiday Type", "lookups/holiday-type", { span: 6 }),
            f.date("holidayDate", "Business Date", { required: true, default: "businessDate", span: 6 }),
            f.text("description", "Description", { span: 6 }),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/setup/designations",
    api: "designations",
    crumbs: ["Designation", "Index"],
    list: { title: "Designation List", columns: [c("code", "Designation Code"), c("name", "Designation Name")] },
    form: {
      title: "Designation Create",
      sections: [{ columns: 1, fields: [f.text("code", "Designation Code", { required: true, span: 6 }), f.text("name", "Designation Name", { required: true, span: 6 })] }],
    },
  },
  {
    kind: "crud",
    route: "/setup/approval-ceilings",
    api: "approval-ceilings",
    crumbs: ["ApproveCeiling", "Index"],
    list: {
      title: "Approve Ceiling List",
      columns: [c("role.name", "Role Name"), c("product.name", "Product"), c("maxAmount", "Max Amount", "money")],
    },
    form: {
      title: "Approve Ceiling Create",
      sections: [
        {
          columns: 1,
          fields: [
            f.select("roleId", "Role", "roles", { required: true, span: 6 }),
            f.select("productId", "Product", "products?productType=loan", { emptyLabel: "All Products", span: 6 }),
            f.money("maxAmount", "Max Amount", { required: true, span: 6 }),
          ],
        },
      ],
    },
  },
  {
    kind: "crud",
    route: "/setup/product-mapping",
    api: "product-account-map",
    crumbs: ["ProductMapping", "Index"],
    list: {
      title: "Product Mapping List",
      columns: [
        c("product.code", "Product Code"),
        c("product.name", "Product Name"),
        c("event", "Event"),
        c("debitAccount.code", "Debit Account"),
        c("creditAccount.code", "Credit Account"),
      ],
    },
    form: {
      title: "Product Mapping Create",
      sections: [
        {
          fields: [
            f.select("productId", "Product", "products", { required: true }),
            f.choice(
              "event",
              "Event",
              [
                "disbursement",
                "principal_collection",
                "sc_collection",
                "savings_deposit",
                "savings_withdrawal",
                "savings_interest",
                "penalty",
                "write_off",
                "rebate",
                "fee_admission",
                "fee_passbook",
                "fee_loan_form",
                "insurance",
                "misc",
              ],
              { required: true },
            ),
            f.ac("debitAccountId", "Debit Account", "acc-charts/search?transactionOnly=true", { required: true }),
            f.ac("creditAccountId", "Credit Account", "acc-charts/search?transactionOnly=true", { required: true }),
          ],
        },
      ],
    },
  },
];

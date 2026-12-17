import { f, officeField } from "../helpers";
import type { PageDef } from "../types";

const businessDate = f.date("businessDate", "BusinessDate", { default: "businessDate", readOnly: true });
const processDate = f.date("processDate", "Process Date", { default: "businessDate", required: true });

export const processPages: PageDef[] = [
  { kind: "process", route: "/process/post-to-ledger", slug: "post-to-ledger", title: "Post To Ledger Process", fields: [businessDate] },
  {
    kind: "process",
    route: "/process/day-start",
    slug: "day-start",
    title: "Start Work Process",
    fields: [officeField("OfficeId"), f.date("businessDate", "BusinessDate", { required: true })],
  },
  { kind: "process", route: "/process/half-yearly-interest-add", slug: "half-yearly-interest-add", title: "Half Yearly Process" },
  { kind: "process", route: "/process/auto-vouchers", slug: "auto-vouchers", title: "AutoVoucherCollection Process" },
  {
    kind: "process",
    route: "/process/day-end",
    slug: "day-end",
    title: "Complete Work Process",
    confirm: "Complete the work of this business day? The day will be closed.",
  },
  { kind: "process", route: "/process/llp-voucher", slug: "llp-voucher", title: "LLP Voucher Process", fields: [processDate], preview: true },
  {
    kind: "process",
    route: "/process/month-closing",
    slug: "month-closing",
    title: "Monthly Process",
    fields: [processDate, f.bool("force", "Close even if the last closed day is not near month end")],
    confirm: "Run the monthly process for this date?",
  },
  {
    kind: "process",
    route: "/process/year-closing",
    slug: "year-closing",
    title: "Year Closing Process",
    confirm: "Run the year closing process? This closes the financial year.",
  },
  { kind: "process", route: "/process/half-yearly-interest", slug: "half-yearly-interest", title: "Half Yearly Process" },
  { kind: "process", route: "/process/pre-year-closing", slug: "pre-year-closing", title: "Pre Year Closing" },
];

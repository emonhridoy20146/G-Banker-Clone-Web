// Development stand-in for the MicroFin Banker API, so the web app can be opened before the real
// backend (g-banker-clone-api) is running. It follows docs/api-contract/04-api-contract.md loosely:
// every resource is a generic in-memory list with paging, search and sorting. Data is lost on restart.
// Run: npm run mock      (listens on http://localhost:4000, sign in with the demo user in README.md)
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const PORT = Number(process.env.MOCK_PORT ?? 4000);
const read = (file) => JSON.parse(readFileSync(fileURLToPath(new URL(`../docs/api-contract/catalog/${file}`, import.meta.url)), "utf8"));
const pages = read("pages.json");
const reports = read("reports.json");

const BUSINESS_DATE = "2026-12-17";
const DEMO = { username: "0001", password: "demo1234" };

function menuTree(parentKey) {
  return pages
    .filter((p) => p.parentKey === parentKey && p.inSidebar !== false)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((p) => ({ key: p.key, name: p.name, route: p.route, level: "full", children: menuTree(p.key) }));
}

const office = { id: 4, code: "0001", name: "Demo Branch", level: 4 };
const seed = {
  offices: [
    { id: 1, code: "100000", name: "Head Office", level: 1, parentId: null },
    { id: 2, code: "01", name: "Demo Zone", level: 2, parentId: 1 },
    { id: 3, code: "101", name: "Demo Area", level: 3, parentId: 2 },
    { ...office, parentId: 3, operationStartDate: "2021-01-01", investor: { id: 1, code: "01", name: "Loan Program" } },
  ],
  investors: [
    { id: 1, code: "01", name: "Loan Program" },
    { id: 2, code: "02", name: "Write-off Loan" },
    { id: 3, code: "10", name: "Saving Program" },
  ],
  purposes: ["Grocery Shop", "Land Purchase", "Stock Business", "Fish Business", "Paddy Cultivation", "Poultry", "Tailoring"].map((name, i) => ({
    id: i + 1,
    code: String(i + 1).padStart(3, "0"),
    name,
  })),
  products: [
    ["01.01", "Daily Loan -(115 Day15%)", "loan", "15", 115, "01.00", "0.0088", "0.0012", "D"],
    ["02.01", "Monthly-01Years", "loan", "24", 12, "02.00", "0.084", "0.016", "M"],
    ["05.01", "Product Loan-6M", "loan", "15", 6, "05.00", "0.1667", "0.025", "M"],
    ["21.01", "General Savings", "savings", "6", 0, "21.00", "0", "0", "W"],
    ["22.01", "Share Holder Savings", "savings", "6", 0, "22.00", "0", "0", "W"],
  ].map(([code, name, productType, scRate, duration, mainProductCode, loanInstallmentFactor, scInstallmentFactor, paymentFrequency], i) => ({
    id: i + 1, code, name, productType, scRate, duration, mainProductCode, loanInstallmentFactor, scInstallmentFactor,
    savingsInstallment: "0.00", minLimit: "1000.00", maxLimit: "5000000.00", scCalcMethod: "F", paymentFrequency,
  })),
  designations: [{ id: 1, code: "01", name: "Branch Manager" }, { id: 2, code: "02", name: "Field Officer" }],
  employees: [
    { id: 1, code: "0001", name: "Demo Manager", officeId: 4, office, gender: "male", status: "active", designation: { id: 1, name: "Branch Manager" }, joiningDate: "2021-01-01", birthDate: "1990-01-01", address: "Demo" },
    { id: 2, code: "0002", name: "Demo Field Officer", officeId: 4, office, gender: "female", status: "active", designation: { id: 2, name: "Field Officer" }, joiningDate: "2022-03-01", birthDate: "1995-05-05", address: "Demo" },
  ],
  centers: [
    { id: 1, code: "0001", name: "Golap Samity", officeId: 4, office, samityType: "female", collectionType: "regular", collectionDay: 2, status: "active", employeeId: 2, employee: { id: 2, name: "Demo Field Officer" }, openingDate: "2022-04-01" },
    { id: 2, code: "0002", name: "Shapla Samity", officeId: 4, office, samityType: "female", collectionType: "regular", collectionDay: 4, status: "active", employeeId: 2, employee: { id: 2, name: "Demo Field Officer" }, openingDate: "2023-01-10" },
  ],
  "member-categories": [{ id: 1, code: "01", name: "General", admissionFee: "20.00", passbookFee: "10.00", loanFormFee: "30.00" }],
  roles: ["Super Admin", "Administrator", "Manager", "Accountant", "FO"].map((name, i) => ({ id: i + 1, name })),
  users: [{ id: 1, username: "0001", fullName: "Demo Manager", email: "manager@example.com", roleId: 2, role: { id: 2, name: "Administrator" } }],
  members: [
    { id: 1, code: "000100000001", name: "Rahima Begum", centerId: 1, center: { id: 1, code: "0001", name: "Golap Samity" }, office, gender: "female", phone: "01700000001", status: "active", joiningDate: "2022-04-05", category: { id: 1, name: "General" }, memberType: "member" },
    { id: 2, code: "000100000002", name: "Salma Khatun", centerId: 1, center: { id: 1, code: "0001", name: "Golap Samity" }, office, gender: "female", phone: "01700000002", status: "pending", joiningDate: "2026-12-17", category: { id: 1, name: "General" }, memberType: "member", admissionFee: "20.00", passBookFee: "10.00", loanFormFee: "30.00" },
  ],
};
const store = new Map(Object.entries(seed));
const table = (name) => store.get(name) ?? store.set(name, []).get(name);

const names = (list) => list.map((name) => ({ code: name.toLowerCase().replace(/[^a-z0-9]+/g, "_"), name, nameBn: null }));
const lookups = {
  gender: names(["Female", "Male"]),
  "marital-status": names(["Married", "Unmarried", "Widow", "Divorced"]),
  "holiday-type": names(["Govt. Holiday", "Weekly Holiday", "Special Holiday"]),
  "samity-type": names(["Female", "Male", "Mixed"]),
  "collection-type": [{ code: "R", name: "Regular" }, { code: "S", name: "Special" }],
  "center-type": names(["Samity"]),
  "home-type": names(["Own", "Rented"]),
  education: names(["Illiterate", "Primary", "SSC", "HSC", "Graduate"]),
  occupation: names(["Housewife", "Farmer", "Small Business", "Service"]),
  relation: names(["Son", "Daughter", "Husband", "Wife", "Father", "Mother"]),
  "ident-type": names(["NID", "Birth Certificate", "Passport", "Driving Licence"]),
  citizenship: names(["Bangladeshi"]),
  "member-type": names(["Member", "Non Member"]),
  "transaction-medium": names(["bKash", "Nagad", "Rocket"]),
  "death-type": names(["Gurantor", "Member"]),
  bank: names(["Sonali Bank", "Janata Bank"]),
  "recon-purpose": names(["Fund Transfer", "Loan"]),
  "voucher-types": names(["Cash", "Bank", "Journal"]),
  "sms-type": names(["Collection", "Disbursement", "Greetings"]),
};
const geo = {
  countries: [{ id: 1, code: "BD", name: "Bangladesh" }],
  divisions: [{ id: 1, code: "10", name: "Barishal", countryId: 1 }, { id: 2, code: "30", name: "Dhaka", countryId: 1 }],
  districts: [{ id: 1, code: "78", name: "Patuakhali", divisionId: 1 }, { id: 2, code: "26", name: "Dhaka", divisionId: 2 }],
  upazilas: [{ id: 1, code: "38", name: "Galachipa", districtId: 1 }],
  unions: [{ id: 1, code: "11", name: "Amkhola", upazilaId: 1 }],
  villages: [{ id: 1, code: "01", name: "Demo Village", unionId: 1 }],
};

const dashboard = {
  repayment: { recoverable: "1473000.00", collections: "1448000.00", overdue: "96000.00" },
  profitLoss: { income: "591000.00", expenditure: "464000.00", profitLoss: "127000.00" },
  progress: { admission: 34, disburse: "69", dropout: 5 },
  members: { activeMembers: 479, borrowers: 242, waitingForLoan: 237 },
  yearly: [
    { year: 2024, disbursement: "12", loanRepaid: "12", badLoan: "0", overDue: "0", savings: "2" },
    { year: 2025, disbursement: "85", loanRepaid: "84", badLoan: "0", overDue: "1", savings: "40" },
    { year: 2026, disbursement: "81", loanRepaid: "41", badLoan: "0", overDue: "0", savings: "35" },
  ],
  ratio: { borrowers: 242, dormantMembers: 237 },
  overdueClassification: ["Regular Loan", "1 - 30 Days", "31 - 60 Days", "61 - 90 Days", "91 - 180 Days", "181 - 365 Days", "More than One Year/DurationOver"].map(
    (range, i) => ({ sl: i + 1, range, borrowers: [137, 33, 18, 8, 14, 10, 22][i] }),
  ),
  repaymentClassification: ["TotalCenter", "TotalMember", "TotalLoanee", "TotalSufalonLoanee", "TotalDueLoanee", "TotalDueAmount", "TotalSavings", "TotalDisbursement", "TotalReceivable", "TotalReceived"].map(
    (title, i) => ({ sl: i + 1, title, value: "0" }),
  ),
};

function productListReport() {
  return {
    title: "Product List",
    header: { organization: "Demo Micro Finance Society", lines: [], printDate: BUSINESS_DATE },
    columns: [
      { key: "code", label: "Product Code" },
      { key: "name", label: "Product Name(Short)" },
      { key: "productType", label: "Product Type" },
      { key: "installment", label: "Installment", children: [{ key: "loanInstallmentFactor", label: "Loan", align: "right" }, { key: "scInstallmentFactor", label: "Interest", align: "right" }, { key: "savingsInstallment", label: "Savings", align: "right" }] },
      { key: "scRate", label: "Interest Rate", align: "right" },
      { key: "mainProductCode", label: "Main Item Code" },
    ],
    groups: [{ rows: table("products") }],
    totals: {},
    signatures: ["Accountant", "Organizer"],
  };
}

const send = (res, status, body) => {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  });
  res.end(body === undefined ? "" : JSON.stringify(body));
};
const fail = (res, status, code, message) => send(res, status, { error: { code, message, details: [] } });
const tokens = () => ({ accessToken: "mock-access", refreshToken: "mock-refresh", expiresIn: 900 });

function listRows(rows, query) {
  let out = rows;
  const q = (query.get("q") ?? "").toLowerCase();
  const filterBy = query.get("filterBy");
  if (q) out = out.filter((r) => (filterBy ? [r[filterBy]] : Object.values(r)).some((v) => typeof v !== "object" && String(v ?? "").toLowerCase().includes(q)));
  for (const [key, value] of query) {
    if (["page", "pageSize", "sort", "order", "q", "filterBy", "all", "scope", "view", "dateFrom", "dateTo", "kind", "scheme", "stage", "mode"].includes(key)) continue;
    out = out.filter((r) => r[key] === undefined || String(r[key]) === value);
  }
  const sort = query.get("sort");
  if (sort) {
    const dir = query.get("order") === "desc" ? -1 : 1;
    out = [...out].sort((a, b) => String(a[sort] ?? "").localeCompare(String(b[sort] ?? ""), undefined, { numeric: true }) * dir);
  }
  if (query.get("all") === "true") return { data: out };
  const page = Math.max(1, Number(query.get("page") ?? 1));
  const pageSize = Math.min(500, Number(query.get("pageSize") ?? 10));
  return { data: out.slice((page - 1) * pageSize, page * pageSize), meta: { page, pageSize, total: out.length } };
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}

createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204);
  const url = new URL(req.url, "http://mock");
  if (url.pathname === "/health") return send(res, 200, { status: "ok", version: "mock", time: new Date().toISOString() });
  if (!url.pathname.startsWith("/api/v1/")) return fail(res, 404, "NOT_FOUND", "Not found");
  const parts = url.pathname.slice("/api/v1/".length).split("/").filter(Boolean).map(decodeURIComponent);
  const path = parts.join("/");
  const body = ["POST", "PUT", "PATCH", "DELETE"].includes(req.method) ? await readBody(req) : {};

  if (path === "auth/login") {
    if (body.username !== DEMO.username || body.password !== DEMO.password) return fail(res, 401, "UNAUTHENTICATED", "Invalid user name or password");
    return send(res, 200, { data: { ...tokens(), user: { id: 1 }, offices: [office], needsOfficeSelection: false } });
  }
  if (path === "auth/refresh" || path === "auth/select-office") return send(res, 200, { data: { ...tokens(), offices: [office], needsOfficeSelection: false } });
  if (req.headers.authorization !== "Bearer mock-access") return fail(res, 401, "UNAUTHENTICATED", "Please sign in");
  if (path === "auth/logout" || path === "auth/change-password") return send(res, 204);
  if (path === "auth/offices") return send(res, 200, { data: [office] });
  if (path === "auth/me") {
    return send(res, 200, {
      data: {
        user: { id: 1, username: "0001", fullName: "Demo Manager", email: "manager@example.com", role: { id: 2, name: "Administrator" } },
        organization: { id: 1, name: "Demo Micro Finance Society", appTitle: "Ashar Alo Sarvik Gram Unnoyon Somobay Somiti Limited", logoUrl: null, copyright: "Copyright © Demo Micro Finance Society 2026" },
        office,
        businessDay: { transactionDate: BUSINESS_DATE, weekday: "Thursday", lastDayEnd: "2026-12-15", status: "open" },
      },
    });
  }
  if (path === "auth/menu") return send(res, 200, { data: menuTree(null) });
  if (path === "dashboard") return send(res, 200, { data: dashboard });
  if (path === "lookups") {
    const types = (url.searchParams.get("types") ?? "").split(",").filter(Boolean);
    return send(res, 200, { data: Object.fromEntries(types.map((t) => [t, lookups[t] ?? []])) });
  }
  if (parts[0] === "lookups") return send(res, 200, { data: lookups[parts[1]] ?? [] });
  if (parts[0] === "geo") return send(res, 200, listRows(geo[parts[1]] ?? [], new URLSearchParams([...url.searchParams, ["all", "true"]])));
  if (path === "reports") return send(res, 200, { data: reports.map((r) => ({ ...r, implemented: r.slug === "product-list" })) });
  if (parts[0] === "reports" && parts[2] === "run") {
    if (parts[1] === "product-list" && body.format === "json") return send(res, 200, { data: productListReport() });
    return fail(res, 501, "NOT_IMPLEMENTED", "This report is not available yet");
  }
  if (parts[0] === "process") {
    if (req.method === "GET") return send(res, 200, { data: [] });
    return send(res, 200, { data: { status: "success", message: "Process completed successfully", details: {} } });
  }
  if (path === "members/search") {
    const q = (url.searchParams.get("q") ?? "").toLowerCase();
    return send(res, 200, { data: table("members").filter((m) => `${m.code} ${m.name}`.toLowerCase().includes(q)).slice(0, 20) });
  }
  if (path === "centers/next-code") return send(res, 200, { data: { code: String(table("centers").length + 1).padStart(4, "0") } });

  // Generic resource: /{name}, /{name}/{id} (two-segment names such as mra/welfare-activities included).
  const last = parts[parts.length - 1];
  const hasId = parts.length > 1 && /^\d+$/.test(last);
  const name = (hasId ? parts.slice(0, -1) : parts).join("/");
  const rows = table(name);
  if (!hasId) {
    if (req.method === "GET") return send(res, 200, listRows(rows, url.searchParams));
    if (req.method === "POST") {
      const row = { id: rows.reduce((max, r) => Math.max(max, r.id ?? 0), 0) + 1, ...body };
      rows.push(row);
      return send(res, 201, { data: row });
    }
    return send(res, 200, { data: body });
  }
  const index = rows.findIndex((r) => r.id === Number(last));
  if (index < 0) return fail(res, 404, "NOT_FOUND", "Record not found");
  if (req.method === "GET") return send(res, 200, { data: rows[index] });
  if (req.method === "DELETE") {
    rows.splice(index, 1);
    return send(res, 204);
  }
  rows[index] = { ...rows[index], ...body };
  return send(res, 200, { data: rows[index] });
}).listen(PORT, () => console.log(`Mock API on http://localhost:${PORT}/api/v1 (demo data, nothing is saved)`));

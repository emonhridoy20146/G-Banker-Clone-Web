"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DataGrid } from "@/components/ui/DataGrid";
import { FieldInput } from "@/components/ui/Field";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { c, f, opt } from "@/config/helpers";
import type { ColumnDef } from "@/config/types";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite } from "@/lib/auth";
import { formatMoney, sumMoney } from "@/lib/format";
import { useData } from "@/lib/useApi";
import { getPath, setPath, toNumber, type Row } from "@/lib/util";

/** One editable amount column of a sheet. */
interface InputCol {
  key: string;
  label: string;
}

export interface SheetConfig {
  route: string;
  title: string;
  crumbs: string[];
  /** GET and POST endpoint. */
  path: string;
  query?: Record<string, string>;
  /** Row id sent back on save (`loanId`, `savingsAccountId`). */
  idKey: string;
  columns: ColumnDef[];
  inputs: InputCol[];
  /** `50%` button: half of each row's due amounts. */
  half?: (row: Row) => Row;
  sortable?: boolean;
  append?: boolean;
  reportButton?: { label: string; report: string };
  extraReport?: { label: string; report: string };
}

const SORT_BY = [opt("memberCode", "Member Code"), opt("memberName", "Member Name")];
const ORDER = [opt("asc", "Ascending"), opt("desc", "Descending")];

const centerField = f.select("centerId", "Samity", "centers", { required: true });

/**
 * Samity-wise editable collection sheet (Loan / Savings / Monthly Savings / Savings Interest):
 * pick a samity, edit the amount columns, Save sends every row in one request.
 */
export function CollectionSheet({ config }: { config: SheetConfig }) {
  const canWrite = useCanWrite(config.route);
  const [filter, setFilter] = useState<Row>({ sort: "memberCode", order: "asc" });
  const [applied, setApplied] = useState<Row | null>(null);
  const [append, setAppend] = useState(false);
  const [edits, setEdits] = useState<Record<string, Row>>({});
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);

  const params = applied
    ? {
        ...config.query,
        centerId: applied.centerId as number,
        sort: config.sortable ? (applied.sort as string) : undefined,
        order: config.sortable ? (applied.order as string) : undefined,
        filterBy: (applied.filterBy as string) || undefined,
        q: (applied.q as string) || undefined,
        append: append ? "true" : undefined,
      }
    : undefined;
  const { data, error, loading } = useData<Row[]>(applied ? config.path : null, params, reloadKey);
  const rows = useMemo(() => data ?? [], [data]);

  const rowId = (row: Row) => String(row[config.idKey]);
  const valueOf = (row: Row, key: string) => {
    const edited = edits[rowId(row)]?.[key];
    if (edited !== undefined) return String(edited);
    const v = getPath(row, key);
    return v === null || v === undefined ? "" : String(v);
  };
  const setValue = (row: Row, key: string, value: string) => {
    if (!/^\d*\.?\d*$/.test(value)) return;
    setEdits((all) => ({ ...all, [rowId(row)]: { ...(all[rowId(row)] ?? {}), [key]: value } }));
  };

  const rowTotal = (row: Row) => sumMoney(config.inputs.map((i) => valueOf(row, i.key)));

  const columns: ColumnDef[] = [
    ...config.columns,
    ...config.inputs.map(
      (input): ColumnDef => ({
        key: `__in_${input.key}`,
        label: input.label,
        render: (row) => (
          <input
            className="form-control"
            aria-label={`${input.label} of ${String(getPath(row, "member.code") ?? rowId(row))}`}
            inputMode="decimal"
            disabled={!canWrite}
            value={valueOf(row, input.key)}
            onChange={(e) => setValue(row, input.key, e.target.value)}
          />
        ),
      }),
    ),
    ...(config.inputs.length > 1 && config.idKey === "loanId"
      ? [{ key: "__total", label: "Total", align: "right" as const, render: (row: Row) => formatMoney(rowTotal(row)) }]
      : []),
    c("principalBalance", "Balance", "money", {
      render: (row) => formatMoney(row.principalBalance ?? row.balance),
    }),
  ];

  const save = async () => {
    if (!applied) return;
    setBusy(true);
    setMessage(null);
    try {
      await api.post(config.path, {
        centerId: applied.centerId,
        ...(config.query?.scheme ? { scheme: config.query.scheme } : {}),
        rows: rows.map((row) => ({
          [config.idKey]: row[config.idKey],
          ...Object.fromEntries(config.inputs.map((i) => [i.key, valueOf(row, i.key) || "0"])),
        })),
      });
      setEdits({});
      setReloadKey((k) => k + 1);
      setMessage({ kind: "success", text: "Collection saved successfully." });
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const fillHalf = () => {
    if (!config.half) return;
    const next: Record<string, Row> = {};
    for (const row of rows) next[rowId(row)] = config.half(row);
    setEdits(next);
  };

  const totals = config.inputs.map((i) => sumMoney(rows.map((r) => valueOf(r, i.key))));

  return (
    <PageFrame title={config.title} crumbs={config.crumbs}>
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      {error && <Alert kind="danger">{error.message}</Alert>}
      <form
        className="filter-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (!filter.centerId) {
            setMessage({ kind: "danger", text: "Select a Samity." });
            return;
          }
          setMessage(null);
          setEdits({});
          setApplied(filter);
        }}
      >
        <div className="form-group wide">
          <label>Samity</label>
          <FieldInput field={centerField} values={filter} onChange={(v) => setFilter((s) => setPath(s, "centerId", v))} />
        </div>
        <div className="form-group">
          <label>Filter By</label>
          <select className="form-control" value={String(filter.filterBy ?? "")} onChange={(e) => setFilter((s) => ({ ...s, filterBy: e.target.value }))}>
            <option value="">View All</option>
            {SORT_BY.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>&nbsp;</label>
          <input className="form-control" placeholder="Type Search Text" value={String(filter.q ?? "")} onChange={(e) => setFilter((s) => ({ ...s, q: e.target.value }))} />
        </div>
        {config.sortable && (
          <>
            <div className="form-group">
              <label>Sort By</label>
              <select className="form-control" value={String(filter.sort)} onChange={(e) => setFilter((s) => ({ ...s, sort: e.target.value }))}>
                {SORT_BY.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>&nbsp;</label>
              <select className="form-control" aria-label="Order" value={String(filter.order)} onChange={(e) => setFilter((s) => ({ ...s, order: e.target.value }))}>
                {ORDER.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
        <button type="submit" className="btn btn-primary">
          Search
        </button>
        {config.append && (
          <button type="button" className="btn btn-default" disabled={!applied} onClick={() => setAppend(true)}>
            Append
          </button>
        )}
      </form>

      <div className="grid-wrap">
        <DataGrid
          columns={columns}
          rows={rows}
          loading={loading}
          rowKey={rowId}
          footer={
            rows.length > 0 ? (
              <tr>
                <td colSpan={config.columns.length}>Total</td>
                {totals.map((t, i) => (
                  <td key={i} className="num">
                    {formatMoney(t)}
                  </td>
                ))}
                <td colSpan={columns.length - config.columns.length - totals.length} className="num">
                  {config.inputs.length > 1 && config.idKey === "loanId" ? formatMoney(sumMoney(totals)) : ""}
                </td>
              </tr>
            ) : undefined
          }
        />
        {applied && !loading && rows.length === 0 && <p className="showing">Nothing to collect for this samity today.</p>}
      </div>

      <div className="below-grid">
        {canWrite && (
          <button type="button" className="btn btn-primary btn-sm" disabled={busy || rows.length === 0} onClick={save}>
            {busy ? "Saving…" : "Save"}
          </button>
        )}
        {config.reportButton && (
          <Link className="btn btn-default btn-sm" href={`/reports/open/${config.reportButton.report}`}>
            {config.reportButton.label}
          </Link>
        )}
        {config.half && canWrite && (
          <button type="button" className="btn btn-default btn-sm" disabled={rows.length === 0} onClick={fillHalf}>
            50%
          </button>
        )}
      </div>
    </PageFrame>
  );
}

const half = (v: unknown) => String(Math.round(toNumber(v) / 2));

/** Sheet rows may embed `member` / `product` objects or carry flat `memberCode` / `productCode` keys. */
const either = (key: string, label: string, flatKey: string) =>
  c(key, label, "text", { render: (r: Row) => String(getPath(r, key) ?? r[flatKey] ?? "") });
const memberCols = [either("member.code", "Member Code", "memberCode"), either("member.name", "Member Name", "memberName"), either("product.code", "Product", "productCode")];
const installmentOf = (r: Row) => r.savingsInstallment ?? r.installment;

export const loanSheet: SheetConfig = {
  route: "/transactions/loan-collections",
  title: "Loan Collection",
  crumbs: ["LoanCollection", "Index"],
  path: "collections/loan-sheet",
  idKey: "loanId",
  sortable: true,
  columns: [
    ...memberCols,
    c("loanTerm", "Loan Term"),
    c("installmentNo", "Installment No"),
    c("dueLoan", "Loan Due", "money"),
    c("dueSc", "SC Due", "money"),
    c("recoverable", "Recoverable", "money", { render: (r) => formatMoney(r.recoverable ?? toNumber(r.dueLoan) + toNumber(r.dueSc)) }),
  ],
  inputs: [
    { key: "loanPaid", label: "Loan Paid" },
    { key: "scPaid", label: "SC Paid" },
  ],
  half: (r) => ({ loanPaid: half(r.dueLoan), scPaid: half(r.dueSc) }),
  reportButton: { label: "Collection Info", report: "daily-loan-collection" },
};

export const savingsSheet: SheetConfig = {
  route: "/transactions/savings-collections",
  title: "Savings Collection",
  crumbs: ["SavingCollection", "Index"],
  path: "collections/savings-sheet",
  query: { scheme: "general" },
  idKey: "savingsAccountId",
  columns: [
    ...memberCols,
    c("accountNo", "No of Account"),
    c("savingsInstallment", "Installment", "money", { render: (r) => formatMoney(installmentOf(r)) }),
  ],
  inputs: [
    { key: "deposit", label: "Deposit" },
    { key: "withdrawal", label: "Withdrawal" },
  ],
  half: (r) => ({ deposit: half(installmentOf(r)), withdrawal: "0" }),
  reportButton: { label: "Collection Info", report: "daily-saving-collection" },
};

export const monthlySavingsSheet: SheetConfig = {
  ...savingsSheet,
  route: "/transactions/monthly-savings-collections",
  title: "Monthly Savings Collection",
  crumbs: ["MonthlySavingCollection", "Index"],
  query: { scheme: "monthly" },
  append: true,
};

export const savingsInterestSheet: SheetConfig = {
  route: "/transactions/savings-interest-sheet",
  title: "Savings Bank Interest (New)",
  crumbs: ["SavingsBankInterest", "Index"],
  path: "collections/savings-interest-sheet",
  idKey: "savingsAccountId",
  append: true,
  columns: [
    ...memberCols,
    c("accountNo", "No of Account"),
  ],
  inputs: [{ key: "monthlyInterest", label: "Monthly Interest" }],
};

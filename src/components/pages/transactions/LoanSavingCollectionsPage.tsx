"use client";

import { useState } from "react";
import { ApiTable } from "@/components/crud/ApiTable";
import { deleteColumn } from "@/components/crud/CrudListPage";
import { DataGrid } from "@/components/ui/DataGrid";
import { FieldInput } from "@/components/ui/Field";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { c, f, officeField } from "@/config/helpers";
import type { LoanSummary, SavingsSummary } from "@/config/modules/txShared";
import type { ColumnDef, FieldDef } from "@/config/types";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite, useSession } from "@/lib/auth";
import { formatMoney, sumMoney } from "@/lib/format";
import { useData } from "@/lib/useApi";
import { getPath, toNumber, type Row } from "@/lib/util";
import { applyChange } from "@/components/ui/Field";

interface Entry {
  memberId: number;
  member: Row;
  center: Row;
  loans: { loanId: number; productCode: string; totalPaid: string }[];
  savings: { savingsAccountId: number; productCode: string; deposit: string; withdrawal: string }[];
}

const pickerFields: FieldDef[] = [
  officeField("Office"),
  f.select("centerId", "Samity", "centers", { dependsOn: "officeId" }),
  f.ac("memberId", "Member Code", "members/search", { dependsOn: "centerId" }),
];

const money = (v: string) => /^\d*\.?\d*$/.test(v);

/** Rows may embed `member` / `product` objects or carry flat `memberCode` / `productCode` keys. */
const either = (key: string, label: string, flatKey: string) =>
  c(key, label, "text", { render: (r: Row) => String(getPath(r, key) ?? r[flatKey] ?? "") });

/** Member-wise collection: all loans and savings of one member in one entry; entries are staged, then saved. */
export function LoanSavingCollectionsPage() {
  const { me } = useSession();
  const canWrite = useCanWrite("/transactions/collections");
  const [picker, setPicker] = useState<Row>({ officeId: me.office.id });
  const memberId = picker.memberId as number | undefined;
  const { data: summary, loading } = useData<{ member?: Row; loans?: LoanSummary[]; savingsAccounts?: SavingsSummary[] }>(
    memberId ? `members/${memberId}/summary` : null,
  );
  const [paid, setPaid] = useState<Record<string, string>>({});
  const [deposit, setDeposit] = useState<Record<string, Row>>({});
  const [staged, setStaged] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);

  const loans = summary?.loans ?? [];
  const savings = summary?.savingsAccounts ?? [];
  const entryTotal = sumMoney([
    ...loans.map((l) => paid[String(l.id)]),
    ...savings.map((s) => deposit[String(s.id)]?.deposit),
  ]) - sumMoney(savings.map((s) => deposit[String(s.id)]?.withdrawal));

  const add = () => {
    if (!memberId || !summary?.member) return;
    const entry: Entry = {
      memberId,
      member: summary.member,
      center: (summary.member.center as Row) ?? {},
      loans: loans
        .filter((l) => toNumber(paid[String(l.id)]) > 0)
        .map((l) => ({ loanId: l.id, productCode: l.product?.code ?? "", totalPaid: paid[String(l.id)] })),
      savings: savings
        .filter((s) => toNumber(deposit[String(s.id)]?.deposit) > 0 || toNumber(deposit[String(s.id)]?.withdrawal) > 0)
        .map((s) => ({
          savingsAccountId: s.id,
          productCode: s.product?.code ?? "",
          deposit: String(deposit[String(s.id)]?.deposit ?? "0"),
          withdrawal: String(deposit[String(s.id)]?.withdrawal ?? "0"),
        })),
    };
    if (!entry.loans.length && !entry.savings.length) {
      setMessage({ kind: "danger", text: "Type a paid, deposit or withdrawal amount first." });
      return;
    }
    setMessage(null);
    setStaged((s) => [...s.filter((e) => e.memberId !== memberId), entry]);
    setPaid({});
    setDeposit({});
    setPicker((p) => ({ officeId: p.officeId, centerId: p.centerId }));
  };

  const edit = (entry: Entry) => {
    setStaged((s) => s.filter((e) => e !== entry));
    setPicker((p) => ({ ...p, centerId: entry.center.id ?? p.centerId, memberId: entry.memberId }));
    setPaid(Object.fromEntries(entry.loans.map((l) => [String(l.loanId), l.totalPaid])));
    setDeposit(Object.fromEntries(entry.savings.map((s) => [String(s.savingsAccountId), { deposit: s.deposit, withdrawal: s.withdrawal }])));
  };

  const save = async () => {
    setBusy(true);
    setMessage(null);
    const failed: Entry[] = [];
    let firstError = "";
    for (const entry of staged) {
      try {
        await api.post("collections", {
          memberId: entry.memberId,
          loans: entry.loans.map(({ loanId, totalPaid }) => ({ loanId, totalPaid })),
          savings: entry.savings.map(({ savingsAccountId, deposit: d, withdrawal }) => ({ savingsAccountId, deposit: d, withdrawal })),
        });
      } catch (e) {
        failed.push(entry);
        firstError ||= `${String(entry.member.code ?? "")}: ${errorMessage(e)}`;
      }
    }
    setStaged(failed);
    setBusy(false);
    setReloadKey((k) => k + 1);
    setMessage(failed.length ? { kind: "danger", text: `${failed.length} entr${failed.length === 1 ? "y was" : "ies were"} not saved. ${firstError}` } : { kind: "success", text: "Collection saved successfully." });
  };

  const removeSaved = async (row: Row) => {
    if (!window.confirm("Delete this collection entry?")) return;
    try {
      await api.del(`collections/${row.id}`);
      setReloadKey((k) => k + 1);
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    }
  };

  const stagedRows = staged.map((e, i) => ({
    i,
    entry: e,
    samityCode: e.center.code,
    memberCode: e.member.code,
    memberName: e.member.name,
    productCode: [...e.loans.map((l) => l.productCode), ...e.savings.map((s) => s.productCode)].join(", "),
    totalPaid: sumMoney(e.loans.map((l) => l.totalPaid)),
    deposit: sumMoney(e.savings.map((s) => s.deposit)),
    withdrawal: sumMoney(e.savings.map((s) => s.withdrawal)),
  }));
  const sum = (key: "totalPaid" | "deposit" | "withdrawal") => sumMoney(stagedRows.map((r) => r[key]));

  const input = (value: string | undefined, onChange: (v: string) => void, label: string) => (
    <input className="form-control" aria-label={label} inputMode="decimal" disabled={!canWrite} value={value ?? ""} onChange={(e) => money(e.target.value) && onChange(e.target.value)} />
  );

  const loanColumns: ColumnDef[] = [
    c("product.name", "Product Name"),
    { key: "__paid", label: "Paid", render: (r) => input(paid[String(r.id)], (v) => setPaid((p) => ({ ...p, [String(r.id)]: v })), `Paid ${r.product && (r.product as Row).code}`) },
    c("principalPaid", "Loan Paid", "money"),
    c("scPaid", "SC Paid", "money"),
    c("recoverable", "Recoverable", "money", { render: (r) => formatMoney(toNumber(r.dueLoan) + toNumber(r.dueSc)) }),
    c("principalBalance", "Balance", "money"),
    c("installmentNo", "Installment No"),
  ];
  const savingColumns: ColumnDef[] = [
    c("product.name", "Product Name"),
    {
      key: "__dep",
      label: "Deposit",
      render: (r) => input(deposit[String(r.id)]?.deposit as string, (v) => setDeposit((d) => ({ ...d, [String(r.id)]: { ...d[String(r.id)], deposit: v } })), "Deposit"),
    },
    {
      key: "__wd",
      label: "Withdrawal",
      render: (r) =>
        input(deposit[String(r.id)]?.withdrawal as string, (v) => setDeposit((d) => ({ ...d, [String(r.id)]: { ...d[String(r.id)], withdrawal: v } })), "Withdrawal"),
    },
    c("balance", "Balance", "money"),
  ];

  return (
    <PageFrame title="Collections" crumbs={["Collection", "Index"]}>
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      <div className="form-grid">
        {pickerFields.map((field) => (
          <div key={field.key} className="form-group" style={{ gridColumn: "span 4" }}>
            <label>{field.label}</label>
            <FieldInput field={field} values={picker} onChange={(v, o) => setPicker((p) => applyChange(pickerFields, p, field, v, o))} />
          </div>
        ))}
      </div>
      {memberId && loading && <p className="spinner-note">Loading…</p>}
      {memberId && summary && (
        <div className="dash-row" style={{ marginBottom: 12 }}>
          <section>
            <h3 className="section-title">Loan List</h3>
            <DataGrid columns={loanColumns} rows={loans} />
          </section>
          <section>
            <h3 className="section-title">Saving List</h3>
            <DataGrid columns={savingColumns} rows={savings} />
          </section>
        </div>
      )}
      {memberId && summary && canWrite && (
        <div className="form-actions" style={{ alignItems: "center" }}>
          <button type="button" className="btn btn-success btn-sm" onClick={add}>
            Add
          </button>
          <strong>Total: {formatMoney(entryTotal)}</strong>
        </div>
      )}

      <div className="grid-wrap">
        <DataGrid
          rows={stagedRows}
          rowKey={(r) => String(r.i)}
          columns={[
            c("samityCode", "Samity Code"),
            c("memberCode", "Member Code"),
            c("memberName", "Member Name"),
            c("productCode", "Product Code"),
            c("totalPaid", "Total Paid", "money"),
            c("deposit", "Deposit", "money"),
            c("withdrawal", "WithDrawal", "money"),
            {
              key: "__edit",
              label: "Edit",
              render: (r) => (
                <button type="button" className="btn btn-link btn-xs" onClick={() => edit((r as { entry: Entry }).entry)}>
                  Edit
                </button>
              ),
            },
          ]}
        />
      </div>
      <div className="form-actions" style={{ marginTop: 12, alignItems: "center", gap: 24 }}>
        {canWrite && (
          <button type="button" className="btn btn-primary btn-sm" disabled={busy || staged.length === 0} onClick={save}>
            {busy ? "Saving…" : "Save"}
          </button>
        )}
        <span>Total Paid: {formatMoney(sum("totalPaid"))}</span>
        <span>Total Deposit: {formatMoney(sum("deposit"))}</span>
        <span>Total WithDrawal: {formatMoney(sum("withdrawal"))}</span>
        <span>Total Recovery: {formatMoney(sum("totalPaid") + sum("deposit") - sum("withdrawal"))}</span>
      </div>

      <h3 className="section-title">Today&apos;s Collections</h3>
      <ApiTable
        path="collections"
        query={picker.centerId ? { centerId: picker.centerId as number } : {}}
        reloadKey={reloadKey}
        columns={[
          either("center.code", "Samity Code", "centerCode"),
          either("member.code", "Member Code", "memberCode"),
          either("member.name", "Member Name", "memberName"),
          either("product.code", "Product Code", "productCode"),
          c("totalPaid", "Total Paid", "money"),
          c("deposit", "Deposit", "money"),
          c("withdrawal", "WithDrawal", "money"),
          // Entries saved from the loan / savings sheets are listed but can only be changed on those sheets.
          ...(canWrite ? [{ ...deleteColumn(removeSaved), render: (row: Row) => (row.editable === false ? <span title="Saved from a collection sheet">Sheet</span> : deleteColumn(removeSaved).render?.(row, 0)) }] : []),
        ]}
      />
    </PageFrame>
  );
}

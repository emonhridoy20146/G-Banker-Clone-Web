"use client";

import { useState } from "react";
import { ApiTable } from "@/components/crud/ApiTable";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { f } from "@/config/helpers";
import type { ColumnDef } from "@/config/types";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite } from "@/lib/auth";
import type { Row } from "@/lib/util";
import { LOAN_FILTERS, proposalColumns } from "./LoanApprovalsPage";
import { MemberLoanDetail } from "./LoanPopups";

/** Partial disbursements: type the amount on a row, then PartialDisburse; Reject drops the proposal. */
export function PartialDisbursementsPage() {
  const canWrite = useCanWrite("/transactions/partial-disbursements");
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [detailOf, setDetailOf] = useState<Row | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);

  const act = async (row: Row, kind: "partial-disburse" | "reject") => {
    const amount = amounts[String(row.id)];
    if (kind === "partial-disburse" && !amount) {
      setMessage({ kind: "danger", text: "Type the Partial Amount first." });
      return;
    }
    if (kind === "reject" && !window.confirm("Reject this loan?")) return;
    setBusy(row.id as number);
    setMessage(null);
    try {
      await api.post(`loans/${row.id}/${kind}`, kind === "reject" ? {} : { amount });
      setMessage({ kind: "success", text: kind === "reject" ? "Loan rejected." : "Partial amount disbursed." });
      setAmounts((a) => ({ ...a, [String(row.id)]: "" }));
      setReloadKey((k) => k + 1);
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const columns: ColumnDef[] = [
    {
      key: "__amount",
      label: "Partial Amount",
      render: (row) => (
        <input
          className="form-control"
          aria-label={`Partial amount for ${row.loanNo ?? row.id}`}
          inputMode="decimal"
          disabled={!canWrite}
          value={amounts[String(row.id)] ?? ""}
          onChange={(e) => /^\d*\.?\d*$/.test(e.target.value) && setAmounts((a) => ({ ...a, [String(row.id)]: e.target.value }))}
        />
      ),
    },
    ...proposalColumns.slice(1),
    ...(canWrite
      ? [
          {
            key: "__partial",
            label: "PartialDisburse",
            render: (row: Row) => (
              <button type="button" className="btn btn-success btn-xs" disabled={busy !== null} onClick={() => act(row, "partial-disburse")}>
                PartialDisburse
              </button>
            ),
          },
        ]
      : []),
    {
      key: "__detail",
      label: "Mem.LoanDetail",
      render: (row: Row) => (
        <button type="button" className="btn btn-info btn-xs" onClick={() => setDetailOf(row)}>
          Mem.LoanDetail
        </button>
      ),
    },
    ...(canWrite
      ? [
          {
            key: "__reject",
            label: "Reject",
            render: (row: Row) => (
              <button type="button" className="btn btn-danger btn-xs" disabled={busy !== null} onClick={() => act(row, "reject")}>
                Reject
              </button>
            ),
          },
        ]
      : []),
  ];

  return (
    <PageFrame title="Partial Disbursements" crumbs={["PartialDisbursement", "Index"]}>
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      <ApiTable
        path="loans"
        query={{ disbursementType: "partial" }}
        columns={columns}
        filters={[f.select("productId", "Product", "products?productType=loan", { emptyLabel: "View All" })]}
        filterBy={LOAN_FILTERS}
        reloadKey={reloadKey}
      />
      {detailOf && <MemberLoanDetail memberId={(detailOf.memberId ?? (detailOf.member as Row)?.id) as number} onClose={() => setDetailOf(null)} />}
    </PageFrame>
  );
}

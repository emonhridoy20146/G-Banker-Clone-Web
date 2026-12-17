"use client";

import { useState } from "react";
import { ApiTable } from "@/components/crud/ApiTable";
import { Modal } from "@/components/ui/Modal";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { c, opt } from "@/config/helpers";
import type { ColumnDef } from "@/config/types";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite, useSession } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import type { Row } from "@/lib/util";
import { MemberLoanDetail } from "./LoanPopups";

export const LOAN_FILTERS = [opt("memberCode", "Member Code"), opt("productCode", "Product Code"), opt("centerCode", "Samity Code")];

export const proposalColumns: ColumnDef[] = [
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
];

/** "Loan Proposals for Approval": Approve (approved amount; date = business date) and the member's loan history. */
export function LoanApprovalsPage() {
  const { me } = useSession();
  const canWrite = useCanWrite("/transactions/loan-approvals");
  const [approving, setApproving] = useState<Row | null>(null);
  const [amount, setAmount] = useState("");
  const [detailOf, setDetailOf] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);

  const approve = async (reject = false) => {
    if (!approving) return;
    setBusy(true);
    try {
      if (reject) await api.post(`loans/${approving.id}/reject`, {});
      else await api.post(`loans/${approving.id}/approve`, { approvedAmount: amount });
      setMessage({ kind: "success", text: `Loan ${approving.loanNo ?? ""} ${reject ? "rejected" : "approved"}.` });
      setApproving(null);
      setReloadKey((k) => k + 1);
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const columns: ColumnDef[] = [
    ...proposalColumns.slice(0, 7),
    c("purpose.code", "Purpose Code"),
    ...proposalColumns.slice(7),
    ...(canWrite
      ? [
          {
            key: "__approve",
            label: "Approve",
            render: (row: Row) => (
              <button
                type="button"
                className="btn btn-success btn-xs"
                onClick={() => {
                  setMessage(null);
                  setAmount(String(row.appliedAmount ?? ""));
                  setApproving(row);
                }}
              >
                Approve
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
  ];

  return (
    <PageFrame title="Loan Proposals for Approval" crumbs={["LoanApprovalEligible", "Index"]}>
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      <ApiTable path="loans" query={{ status: "proposed" }} columns={columns} filterBy={LOAN_FILTERS} reloadKey={reloadKey} />
      {approving && (
        <Modal
          title="Loan Approve"
          onClose={() => setApproving(null)}
          footer={
            <>
              <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => approve(true)}>
                Reject
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled={busy || !amount} onClick={() => approve(false)}>
                Approve
              </button>
            </>
          }
        >
          <p>
            {String((approving.member as Row | undefined)?.code ?? "")} {String((approving.member as Row | undefined)?.name ?? "")} ·{" "}
            {String((approving.product as Row | undefined)?.code ?? "")} · Term {String(approving.loanTerm ?? "")}
          </p>
          <div className="form-group" style={{ marginBottom: 12 }}>
            <label htmlFor="approved-amount">Approved Amount</label>
            <input
              id="approved-amount"
              className="form-control"
              inputMode="decimal"
              value={amount}
              onChange={(e) => /^\d*\.?\d*$/.test(e.target.value) && setAmount(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Approve Date</label>
            <input className="form-control" readOnly value={formatDate(me.businessDay.transactionDate)} />
          </div>
        </Modal>
      )}
      {detailOf && <MemberLoanDetail memberId={(detailOf.memberId ?? (detailOf.member as Row)?.id) as number} onClose={() => setDetailOf(null)} />}
    </PageFrame>
  );
}

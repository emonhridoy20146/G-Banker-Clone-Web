"use client";

import { DataGrid } from "@/components/ui/DataGrid";
import { Modal } from "@/components/ui/Modal";
import { Alert } from "@/components/ui/PageFrame";
import { c } from "@/config/helpers";
import type { LoanSummary } from "@/config/modules/txShared";
import { useData } from "@/lib/useApi";
import type { Row } from "@/lib/util";

/** "Mem.LoanDetail": every loan of the member with its figures. */
export function MemberLoanDetail({ memberId, title, onClose }: { memberId: number; title?: string; onClose: () => void }) {
  const { data, error, loading } = useData<{ member?: Row; loans?: LoanSummary[] }>(`members/${memberId}/summary`);
  const member = data?.member;
  return (
    <Modal wide title={title ?? "Member Loan Detail"} onClose={onClose}>
      {error && <Alert kind="danger">{error.message}</Alert>}
      {member && (
        <p>
          <strong>{String(member.code ?? "")}</strong> {String(member.name ?? "")}
        </p>
      )}
      <DataGrid
        loading={loading}
        rows={data?.loans ?? []}
        columns={[
          c("loanNo", "Loan No"),
          c("product.code", "Product Code"),
          c("loanTerm", "LoanTerm"),
          c("disburseDate", "Disburse Date", "date"),
          c("principalAmount", "Principal Loan", "money"),
          c("principalPaid", "Loan Repaid", "money"),
          c("principalBalance", "Loan Balance", "money"),
          c("scTotal", "SC Charge", "money"),
          c("scPaid", "SC Paid", "money"),
          c("scBalance", "SC Balance", "money"),
          c("status", "Status"),
        ]}
      />
    </Modal>
  );
}

/** Repayment schedule of a disbursed loan (`GET loans/{id}/schedule`). */
export function LoanSchedule({ loanId, onClose }: { loanId: number; onClose: () => void }) {
  const { data, error, loading } = useData<Row[]>(`loans/${loanId}/schedule`);
  return (
    <Modal wide title="Repayment Schedule" onClose={onClose}>
      {error && <Alert kind="danger">{error.message}</Alert>}
      <DataGrid
        loading={loading}
        rows={data ?? []}
        rowKey={(r) => String(r.installmentNo)}
        columns={[
          c("installmentNo", "Installment No"),
          c("dueDate", "Due Date", "date"),
          c("principalDue", "Loan Inst.", "money"),
          c("scDue", "SC Inst.", "money"),
          c("principalPaid", "Loan Paid", "money"),
          c("scPaid", "SC Paid", "money"),
          c("paidDate", "Paid Date", "date"),
        ]}
      />
    </Modal>
  );
}

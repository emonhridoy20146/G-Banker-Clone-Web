"use client";

import { useState } from "react";
import { ApiTable } from "@/components/crud/ApiTable";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { c, opt } from "@/config/helpers";
import type { ColumnDef } from "@/config/types";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite } from "@/lib/auth";
import type { Row } from "@/lib/util";

/** WriteOff Declaration(New): declared write-offs waiting for final approval; `Add` makes one final. */
export function WriteOffFinalPage() {
  const canWrite = useCanWrite("/transactions/write-offs-final");
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState<number | null>(null);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);

  const finalize = async (row: Row) => {
    const loanId = (row.loanId ?? row.id) as number;
    if (!window.confirm("Final approve this write-off?")) return;
    setBusy(loanId);
    setMessage(null);
    try {
      await api.post(`write-offs/${loanId}/final`, {});
      setMessage({ kind: "success", text: "Write-off approved." });
      setReloadKey((k) => k + 1);
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const columns: ColumnDef[] = [
    c("center.code", "Center Code"),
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
    ...(canWrite
      ? [
          {
            key: "__add",
            label: "Add",
            render: (row: Row) => (
              <button type="button" className="btn btn-success btn-xs" disabled={busy !== null} onClick={() => finalize(row)}>
                Add
              </button>
            ),
          },
        ]
      : []),
  ];

  return (
    <PageFrame title="Final Approved" crumbs={["WriteOffDeclaration", "FinalApproved"]}>
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      <ApiTable path="write-offs" query={{ stage: "eligible" }} columns={columns} filterBy={[opt("memberCode", "Member Code")]} reloadKey={reloadKey} />
    </PageFrame>
  );
}

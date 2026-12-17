"use client";

import { useState } from "react";
import { ApiTable } from "@/components/crud/ApiTable";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { c } from "@/config/helpers";
import type { ColumnDef } from "@/config/types";
import { MEMBER_FILTERS } from "@/config/modules/memberShared";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite } from "@/lib/auth";
import type { Row } from "@/lib/util";

type Fees = Record<string, { admissionFee: string; passbookFee: string; loanFormFee: string }>;

const FEE_KEYS = [
  ["admissionFee", "AdmissionFee"],
  ["passbookFee", "PassBookFee"],
  ["loanFormFee", "LoanFormFee"],
] as const;

/** Pending members with their fees; "Approval" activates the member and books the (editable) fees. */
export function MemberApprovalsPage() {
  const canWrite = useCanWrite("/members/approvals");
  const [fees, setFees] = useState<Fees>({});
  const [busy, setBusy] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);

  const feeOf = (row: Row, key: (typeof FEE_KEYS)[number][0]) => {
    const edited = fees[String(row.id)]?.[key];
    if (edited !== undefined) return edited;
    // The list names the passbook fee `passBookFee` (contract §3.3).
    const raw = key === "passbookFee" ? (row.passBookFee ?? row.passbookFee) : row[key];
    return raw === null || raw === undefined ? "0.00" : String(raw);
  };

  const setFee = (row: Row, key: (typeof FEE_KEYS)[number][0], value: string) => {
    if (!/^\d*\.?\d*$/.test(value)) return;
    setFees((all) => {
      const id = String(row.id);
      const current = all[id] ?? { admissionFee: feeOf(row, "admissionFee"), passbookFee: feeOf(row, "passbookFee"), loanFormFee: feeOf(row, "loanFormFee") };
      return { ...all, [id]: { ...current, [key]: value } };
    });
  };

  const approve = async (row: Row) => {
    if (!window.confirm(`Approve member ${row.code} - ${row.name}?`)) return;
    setBusy(row.id as number);
    setMessage(null);
    try {
      await api.post(`members/${row.id}/approve`, {
        admissionFee: feeOf(row, "admissionFee"),
        passbookFee: feeOf(row, "passbookFee"),
        loanFormFee: feeOf(row, "loanFormFee"),
      });
      setMessage({ kind: "success", text: `Member ${row.code} approved.` });
      setReloadKey((k) => k + 1);
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const columns: ColumnDef[] = [
    c("sl", "SL", "sl"),
    c("photoUrl", "Image", "image"),
    c("code", "Code"),
    c("center.name", "Samity"),
    c("group.code", "Group"),
    c("name", "Name"),
    c("joiningDate", "Joining Date", "date"),
    c("gender", "Gender"),
    c("category.name", "Category"),
    c("nationalId", "NID"),
    c("smartCardNo", "Smart Card"),
    c("phone", "Phone"),
    c("memberType", "Type"),
    ...FEE_KEYS.map(
      ([key, label]): ColumnDef => ({
        key,
        label,
        sortable: false,
        render: (row) => (
          <input
            className="form-control"
            aria-label={`${label} of ${row.code}`}
            inputMode="decimal"
            disabled={!canWrite}
            value={feeOf(row, key)}
            onChange={(e) => setFee(row, key, e.target.value)}
          />
        ),
      }),
    ),
    ...(canWrite
      ? [
          {
            key: "__approve",
            label: "Approval",
            render: (row: Row) => (
              <button type="button" className="btn btn-success btn-xs" disabled={busy !== null} onClick={() => approve(row)}>
                {busy === row.id ? "…" : "Approval"}
              </button>
            ),
          },
        ]
      : []),
  ];

  return (
    <PageFrame title="Member Approval List" crumbs={["Member", "Eligible"]}>
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      <ApiTable path="members" query={{ status: "pending" }} columns={columns} filterBy={MEMBER_FILTERS} pageSize={20} reloadKey={reloadKey} />
    </PageFrame>
  );
}

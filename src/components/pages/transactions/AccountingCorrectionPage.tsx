"use client";

import { useState } from "react";
import { ApiTable } from "@/components/crud/ApiTable";
import { FormSections, toBody, validate } from "@/components/crud/FormSections";
import { Modal } from "@/components/ui/Modal";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { c, f } from "@/config/helpers";
import type { ColumnDef, FieldDef } from "@/config/types";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite } from "@/lib/auth";
import type { Row } from "@/lib/util";

const lineFields = (withNarration: boolean, adding: boolean): FieldDef[] => [
  ...(adding ? [f.text("voucherNo", "Voucher No", { required: true })] : []),
  f.ac("accountId", "Account Code", "acc-charts/search?transactionOnly=true", { required: true }),
  f.money("debit", "Debit", { default: "0" }),
  f.money("credit", "Credit", { default: "0" }),
  ...(withNarration ? [f.text("narration", "Narration", { span: 12 })] : []),
];

/** Account Code Correction: change the account or amounts of a voucher line (mode `add` also adds a line). */
export function AccountingCorrectionPage({ mode }: { mode: "edit" | "add" }) {
  const route = mode === "add" ? "/transactions/corrections/accounting-add" : "/transactions/corrections/accounting";
  const canWrite = useCanWrite(route);
  const withNarration = mode === "edit";
  const [editing, setEditing] = useState<Row | null>(null);
  const [values, setValues] = useState<Row>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  const adding = editing !== null && editing.id === undefined;
  const fields = lineFields(withNarration, adding);

  const open = (row: Row | null) => {
    setErrors({});
    setMessage(null);
    setValues(row ? { accountId: row.accountId ?? (row.account as Row)?.id, debit: row.debit, credit: row.credit, narration: row.narration } : { debit: "0", credit: "0" });
    setEditing(row ?? {});
  };

  const save = async () => {
    const problems = validate(fields, values, !adding);
    setErrors(problems);
    if (Object.keys(problems).length) return;
    setBusy(true);
    try {
      const body = toBody(fields, values, !adding);
      if (adding) await api.post("corrections/account-codes", { ...body, mode: "add" });
      else await api.put(`corrections/account-codes/${editing!.id}`, body);
      setEditing(null);
      setMessage({ kind: "success", text: "Saved successfully." });
      setReloadKey((k) => k + 1);
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const columns: ColumnDef[] = [
    c("trxDate", "Transaction Date", "date"),
    c("voucherNo", "Voucher No"),
    c("voucherType", "Voucher Type"),
    c("account.code", "Account Code"),
    c("account.name", "Account Name"),
    ...(withNarration ? [c("narration", "Narration"), c("reconPurposeCode", "ReconPurpose")] : []),
    c("credit", "Credit", "money"),
    c("debit", "Debit", "money"),
    ...(canWrite
      ? [
          {
            key: "__edit",
            label: "Edit",
            render: (row: Row) => (
              <button type="button" className="btn btn-link btn-xs" onClick={() => open(row)}>
                Edit
              </button>
            ),
          },
        ]
      : []),
  ];

  return (
    <PageFrame
      title="Account Code Correction List"
      crumbs={["AccountingCorrection", mode === "add" ? "CodeAdd" : "Index"]}
      actions={
        mode === "add" && canWrite ? (
          <button type="button" className="btn btn-info btn-sm" onClick={() => open(null)}>
            Add New
          </button>
        ) : null
      }
    >
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      <ApiTable
        path="corrections/account-codes"
        columns={columns}
        filters={[f.date("date", "Date (Transaction Date)", { default: "businessDate" })]}
        search={{ placeholder: "Account Code/Voucher No" }}
        reloadKey={reloadKey}
      />
      {editing && (
        <Modal
          title={adding ? "Add Voucher Line" : `Voucher ${String(editing.voucherNo ?? "")}`}
          onClose={() => setEditing(null)}
          footer={
            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={save}>
              Save
            </button>
          }
        >
          <FormSections sections={[{ columns: 2, fields }]} values={values} errors={errors} onChange={setValues} />
        </Modal>
      )}
    </PageFrame>
  );
}

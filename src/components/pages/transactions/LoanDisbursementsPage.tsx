"use client";

import Link from "next/link";
import { useState } from "react";
import { ApiTable } from "@/components/crud/ApiTable";
import { FormSections, toBody, validate } from "@/components/crud/FormSections";
import { Modal } from "@/components/ui/Modal";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { c, f, isBank, TRANS_TYPES } from "@/config/helpers";
import type { ColumnDef, FieldDef } from "@/config/types";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useCanWrite, useSession } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { toNumber, type Row } from "@/lib/util";
import { LOAN_FILTERS } from "./LoanApprovalsPage";
import { LoanSchedule } from "./LoanPopups";

const disburseFields: FieldDef[] = [
  f.choice("transType", "TransType", TRANS_TYPES, { default: "cash", emptyLabel: false }),
  f.select("bankAccountId", "Bank Name", "acc-charts?isBank=true", { enabledWhen: isBank }),
  f.text("chequeNo", "Cheque No", { enabledWhen: isBank }),
  f.date("chequeIssueDate", "Cheque Issue", { enabledWhen: isBank }),
  f.date("installmentStartDate", "Ins.StartDate", { required: true }),
  f.money("insuranceAmount", "Insurance Amount"),
];

const memberInfo = (row: Row) => {
  const m = (row.member ?? {}) as Row;
  return `${m.code ?? ""} ${m.name ?? ""}`.trim();
};

/** "Loan Disbursement List": approved loans get a Disburse action; disbursed ones show their schedule. */
export function LoanDisbursementsPage() {
  const { me } = useSession();
  const canWrite = useCanWrite("/transactions/loan-disbursements");
  const [disbursing, setDisbursing] = useState<Row | null>(null);
  const [values, setValues] = useState<Row>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [scheduleOf, setScheduleOf] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);

  const open = (row: Row) => {
    setMessage(null);
    setErrors({});
    setValues({ transType: row.transType ?? "cash", installmentStartDate: null, insuranceAmount: row.insuranceAmount ?? null });
    setDisbursing(row);
  };

  const disburse = async () => {
    if (!disbursing) return;
    const problems = validate(disburseFields, values, false);
    if (isBank(values) && !values.bankAccountId) problems.bankAccountId = "Bank Name is required";
    setErrors(problems);
    if (Object.keys(problems).length) return;
    setBusy(true);
    try {
      await api.post(`loans/${disbursing.id}/disburse`, toBody(disburseFields, values, false));
      setMessage({ kind: "success", text: `Loan ${disbursing.loanNo ?? ""} disbursed.` });
      setDisbursing(null);
      setReloadKey((k) => k + 1);
    } catch (e) {
      if (e instanceof ApiError) setErrors(e.fieldErrors());
      setMessage({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const sendSms = async (row: Row) => {
    setMessage(null);
    try {
      await api.post("sms/send", {
        memberId: row.memberId ?? (row.member as Row)?.id,
        message: `Your loan of Tk ${formatMoney(row.principalAmount ?? row.approvedAmount)} has been disbursed on ${me.businessDay.transactionDate ?? ""}.`,
      });
      setMessage({ kind: "success", text: "SMS queued." });
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    }
  };

  const columns: ColumnDef[] = [
    c("office.code", "Office Code"),
    c("center.code", "Samity Code"),
    c("member", "Member Info", "text", { render: memberInfo }),
    c("product.code", "Product Code"),
    c("purpose.name", "Purpose Name"),
    c("principalAmount", "Principal Loan", "money", { render: (r) => formatMoney(r.principalAmount ?? r.approvedAmount) }),
    c("scRate", "SC Rate"),
    c("scTotal", "SC Charge", "money"),
    c("totalWithSc", "Dis.Amt.Wi.SC", "money", {
      render: (r) => formatMoney(toNumber(r.principalAmount ?? r.approvedAmount) + toNumber(r.scTotal)),
    }),
    c("loanInstallment", "Loan Inst.", "money"),
    c("scInstallment", "SC Inst.", "money"),
    c("installmentTotal", "Installment Total", "money", { render: (r) => formatMoney(toNumber(r.loanInstallment) + toNumber(r.scInstallment)) }),
    c("insuranceAmount", "Insurance Amount", "money"),
    c("transType", "TransType"),
    c("bankName", "Bank Name"),
    c("chequeNo", "Cheque No"),
    c("chequeIssueDate", "Cheque Issue", "date"),
    c("installmentStartDate", "Ins.StartDate", "date"),
    c("disburseDate", "Disburse Date", "date"),
    c("status", "Status"),
    {
      key: "__view",
      label: "View",
      render: (row) =>
        row.status === "approved" ? (
          canWrite ? (
            <button type="button" className="btn btn-success btn-xs" onClick={() => open(row)}>
              Disburse
            </button>
          ) : null
        ) : (
          <button type="button" className="btn btn-link btn-xs" onClick={() => setScheduleOf(row.id as number)}>
            View
          </button>
        ),
    },
    {
      key: "__print",
      label: "Print",
      render: (row) =>
        row.status !== "approved" ? (
          <Link className="btn btn-link btn-xs" href="/reports/open/repayment-schedule-report">
            Print
          </Link>
        ) : null,
    },
    {
      key: "__sms",
      label: "SMS",
      render: (row) =>
        row.status !== "approved" && canWrite ? (
          <button type="button" className="btn btn-link btn-xs" onClick={() => sendSms(row)}>
            SMS
          </button>
        ) : null,
    },
  ];

  return (
    <PageFrame title="Loan Disbursement List" crumbs={["LoanDisbursement", "Index"]}>
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      <ApiTable path="loans" query={{ status: "approved,disbursed" }} columns={columns} filterBy={LOAN_FILTERS} reloadKey={reloadKey} />
      <div className="below-grid">
        <Link className="btn btn-default btn-sm" href="/reports/open/disbursement-register">
          Disbursement Info
        </Link>
      </div>
      {disbursing && (
        <Modal
          title={`Disburse · ${memberInfo(disbursing)}`}
          onClose={() => setDisbursing(null)}
          footer={
            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={disburse}>
              {busy ? "Saving…" : "Disburse"}
            </button>
          }
        >
          <p>
            Principal Loan: <strong>{formatMoney(disbursing.approvedAmount ?? disbursing.appliedAmount)}</strong>
          </p>
          <FormSections sections={[{ columns: 2, fields: disburseFields }]} values={values} errors={errors} onChange={setValues} />
        </Modal>
      )}
      {scheduleOf !== null && <LoanSchedule loanId={scheduleOf} onClose={() => setScheduleOf(null)} />}
    </PageFrame>
  );
}

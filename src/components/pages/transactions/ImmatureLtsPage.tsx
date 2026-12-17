"use client";

import { useState } from "react";
import { FormSections } from "@/components/crud/FormSections";
import { MemberImagesAside } from "@/components/pages/members/MemberFormParts";
import { DataGrid } from "@/components/ui/DataGrid";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { c, f } from "@/config/helpers";
import { memberPicker, memberSavingsField, ro } from "@/config/modules/txShared";
import type { FieldDef } from "@/config/types";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { useData } from "@/lib/useApi";
import { toNumber, type Row } from "@/lib/util";

const pickFields: FieldDef[] = [
  f.select("centerId", "Select Center", "centers"),
  memberPicker("Member"),
  memberSavingsField("savingsAccountId", "Select Product", { fill: { accountNo: "accountNo" } }),
  ro("accountNo", "Select No Of Account"),
];

const calcFields: FieldDef[] = [
  ro("calcInterest", "Calc Interest"),
  ro("deposit", "Deposit"),
  f.money("approveInterest", "Approve Interest"),
  ro("withdraw", "Withdraw"),
  ro("balance", "Balance"),
  ro("memberRefund", "Member Refund", {
    compute: (v) => (v.balance === undefined || v.balance === null ? "" : formatMoney(toNumber(v.balance) + toNumber(v.approveInterest))),
  }),
];

/** Immature LTS: close a long-term savings scheme early with a reduced interest (Calc Interest → Approve → Save). */
export function ImmatureLtsPage() {
  const canWrite = useCanWrite("/transactions/immature-lts");
  const [values, setValues] = useState<Row>({});
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  const accountId = values.savingsAccountId as number | undefined;
  const { data: history } = useData<Row[]>(accountId ? "immature-lts" : null, accountId ? { savingsAccountId: accountId } : undefined, reload);

  const calc = async () => {
    if (!accountId) return;
    setBusy(true);
    setMessage(null);
    try {
      const r = await api.post<Row>("immature-lts/calc", { savingsAccountId: accountId });
      setValues((v) => ({ ...v, ...r, approveInterest: r.approveInterest ?? r.calcInterest }));
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!accountId) return;
    if (!window.confirm("Close this savings account and refund the member?")) return;
    setBusy(true);
    setMessage(null);
    try {
      await api.post("immature-lts", { savingsAccountId: accountId, approveInterest: values.approveInterest ?? "0" });
      setMessage({ kind: "success", text: "Saved successfully." });
      setReload((r) => r + 1);
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageFrame title="Immature LTS" crumbs={["ImmatureLTS", "Index"]}>
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 300px", gap: 28 }}>
        <div>
          <FormSections sections={[{ fields: pickFields }]} values={values} onChange={(v) => setValues(v)} />
          <FormSections sections={[{ columns: 3, fields: calcFields }]} values={values} onChange={setValues} disabled={!canWrite} />
        </div>
        <MemberImagesAside values={values} onChange={setValues} editing={false} />
      </div>
      {canWrite && (
        <div className="form-actions">
          <button type="button" className="btn btn-info btn-sm" disabled={!accountId || busy} onClick={calc}>
            Calc Interest
          </button>
          <button type="button" className="btn btn-primary btn-sm" disabled={!accountId || busy || values.calcInterest === undefined} onClick={save}>
            Save
          </button>
        </div>
      )}
      <div className="grid-wrap">
        <DataGrid
          rows={history ?? []}
          columns={[
            c("calcInterest", "Cal Interest", "money"),
            c("deposit", "Deposit", "money"),
            c("withdrawal", "WithDrawal", "money"),
            c("approveInterest", "Approve Interest", "money"),
            c("transDate", "Trans Date", "date"),
            c("thisYearInterest", "ThisYearInterest", "money"),
            c("interestRate", "Interest Rate"),
            c("withdrawalRate", "Withdrawal Rate"),
            c("openingDate", "Opening Date", "date"),
            c("scheme", "Scheme"),
            c("life", "Life"),
            c("collected", "Collected"),
          ]}
        />
      </div>
    </PageFrame>
  );
}

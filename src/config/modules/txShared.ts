import type { Option } from "@/lib/options";
import { toNumber, type Row } from "@/lib/util";
import { f } from "../helpers";
import type { FieldDef } from "../types";

/** A member's loan as `members/{id}/summary` returns it (fields used by the transaction screens). */
export interface LoanSummary extends Row {
  id: number;
  loanNo?: string;
  product?: { id: number; code: string; name: string };
  loanTerm?: number;
  principalAmount?: string;
  principalPaid?: string;
  scTotal?: string;
  scPaid?: string;
  principalBalance?: string;
  scBalance?: string;
  fine?: string;
  installmentNo?: number;
  loanInstallment?: string;
  scInstallment?: string;
  dueLoan?: string;
  dueSc?: string;
  disburseDate?: string;
  duration?: number;
}

export interface SavingsSummary extends Row {
  id: number;
  product?: { id: number; code: string; name: string };
  accountNo?: number;
  balance?: string;
  savingsInstallment?: string;
}

interface Summary {
  member?: Row;
  loans?: LoanSummary[];
  savingsAccounts?: SavingsSummary[];
}

const summaryPath = (memberKey: string) => (v: Row) => {
  const id = memberKeyValue(v, memberKey);
  return id ? `members/${id}/summary` : null;
};

function memberKeyValue(v: Row, key: string): unknown {
  return key.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Row)[k] : undefined), v);
}

export const loanLabel = (l: LoanSummary) => `${l.product?.code ?? ""} - ${l.product?.name ?? ""} (Term ${l.loanTerm ?? ""})`;
export const savingsLabel = (s: SavingsSummary) => `${s.product?.code ?? ""} - ${s.product?.name ?? ""} (Acc ${s.accountNo ?? ""})`;

/** Select of the chosen member's loans; `fill` copies loan figures into read-only boxes. */
export function memberLoanField(key: string, label: string, extra: Partial<FieldDef> = {}, memberKey = "memberId"): FieldDef {
  return {
    key,
    label,
    type: "select",
    dependsOn: memberKey,
    optionsFrom: {
      path: summaryPath(memberKey),
      map: (data) => ((data as Summary).loans ?? []).map((l): Option => ({ value: l.id, label: loanLabel(l), row: l })),
    },
    ...extra,
  };
}

export function memberSavingsField(key: string, label: string, extra: Partial<FieldDef> = {}, memberKey = "memberId"): FieldDef {
  return {
    key,
    label,
    type: "select",
    dependsOn: memberKey,
    optionsFrom: {
      path: summaryPath(memberKey),
      map: (data) => ((data as Summary).savingsAccounts ?? []).map((s): Option => ({ value: s.id, label: savingsLabel(s), row: s })),
    },
    ...extra,
  };
}

/** Member autocomplete that also copies the photo and signature for the form's side panel. */
export function memberPicker(label = "Member", extra: Partial<FieldDef> = {}): FieldDef {
  return f.ac("memberId", label, "members/search", {
    dependsOn: "centerId",
    required: true,
    placeholder: "Type member code or name",
    fill: { memberPhotoUrl: "photoUrl", memberSignatureUrl: "signatureUrl" },
    ...extra,
  });
}

/** Read-only loan figures copied from the chosen loan (`info.*` keys are never sent). */
export const LOAN_INFO_FILL = {
  "info.loanTerm": "loanTerm",
  "info.principalAmount": "principalAmount",
  "info.principalPaid": "principalPaid",
  "info.scTotal": "scTotal",
  "info.scPaid": "scPaid",
  "info.principalBalance": "principalBalance",
  "info.scBalance": "scBalance",
  "info.fine": "fine",
  "info.installmentNo": "installmentNo",
  "info.dueSc": "dueSc",
  "info.disburseDate": "disburseDate",
  "info.duration": "duration",
};

export const ro = (key: string, label: string, extra: Partial<FieldDef> = {}): FieldDef => ({ key, label, type: "text", readOnly: true, ...extra });

/** Preview of how a payment is split: service charge due first, the rest to principal (the server does the real split). */
export function splitPayment(v: Row): { sc: number; loan: number } {
  const total = toNumber(v.totalPaid);
  const info = (v.info ?? {}) as Row;
  const scDue = toNumber(info.dueSc ?? info.scBalance);
  const sc = Math.min(total, Math.max(0, scDue));
  return { sc, loan: Math.round((total - sc) * 100) / 100 };
}

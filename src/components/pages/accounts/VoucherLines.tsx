"use client";

import { useState } from "react";
import { Autocomplete } from "@/components/ui/Autocomplete";
import { TrashIcon } from "@/components/ui/Icons";
import type { FormExtraProps } from "@/config/types";
import { formatMoney, sumMoney } from "@/lib/format";
import type { Option } from "@/lib/options";
import { toNumber, type Row } from "@/lib/util";

export interface VoucherLine extends Row {
  accountId: number | string;
  account?: { id?: number | string; code?: string; name?: string };
  debit: string | number;
  credit: string | number;
  narration?: string;
}

const PENNY = 0.005;
/** A voucher needs a debit side and a credit side. */
const MIN_LINES = 2;
const ROW_GAP = 10;
const GRID_MARGIN = 8;
/** Money as typed: digits with at most two decimals. Accepts "1250", "12.5"; rejects "1.234", "12a". */
const MONEY_INPUT = /^\d*\.?\d{0,2}$/;

function totals(lines: VoucherLine[]) {
  return { debit: sumMoney(lines.map((l) => l.debit)), credit: sumMoney(lines.map((l) => l.credit)) };
}

/** Save is allowed only with at least two lines and debit equal to credit. */
export function voucherProblem(values: Row): string | null {
  const lines = (values.lines as VoucherLine[] | undefined) ?? [];
  if (lines.length < MIN_LINES) return "Add at least one debit and one credit line.";
  const t = totals(lines);
  if (Math.abs(t.debit - t.credit) > PENNY) return `Debit (${formatMoney(t.debit)}) and Credit (${formatMoney(t.credit)}) must be equal.`;
  return null;
}

/** Strips the display-only `account` object from each line before saving. */
export function cleanVoucherLines(body: Row): Row {
  const lines = ((body.lines as VoucherLine[] | undefined) ?? []).map((l) => ({
    accountId: l.accountId,
    debit: toNumber(l.debit),
    credit: toNumber(l.credit),
    narration: l.narration || undefined,
  }));
  return { ...body, lines };
}

/** "Voucher Create" line editor: Voucher Type, Account, amount, Add; the grid below holds the lines. */
export function VoucherLines({ values, onChange, disabled }: FormExtraProps) {
  const lines = (values.lines as VoucherLine[] | undefined) ?? [];
  const [side, setSide] = useState<"debit" | "credit">("debit");
  const [account, setAccount] = useState<Option | null>(null);
  const [amount, setAmount] = useState("");
  const [narration, setNarration] = useState("");
  const t = totals(lines);
  const balanced = lines.length > 0 && Math.abs(t.debit - t.credit) <= PENNY;

  const add = () => {
    if (!account || !toNumber(amount)) return;
    const row = account.row as Row | undefined;
    const line: VoucherLine = {
      accountId: account.value,
      account: { id: account.value, code: row?.code as string | undefined, name: (row?.name as string | undefined) ?? account.label },
      debit: side === "debit" ? amount : 0,
      credit: side === "credit" ? amount : 0,
      narration,
    };
    onChange({ ...values, lines: [...lines, line] });
    setAccount(null);
    setAmount("");
    setNarration("");
    setSide(side === "debit" ? "credit" : "debit");
  };

  return (
    <div style={{ margin: "6px 0 16px" }}>
      <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "140px minmax(0, 2fr) 150px 150px minmax(0, 1fr) auto", gap: ROW_GAP, alignItems: "end" }}>
        <div className="form-group">
          <label htmlFor="vl-side">Voucher Type</label>
          <select id="vl-side" className="form-control" value={side} disabled={disabled} onChange={(e) => setSide(e.target.value as "debit" | "credit")}>
            <option value="debit">Debit</option>
            <option value="credit">Credit</option>
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="vl-account">Account</label>
          <Autocomplete
            id="vl-account"
            source="acc-charts/search"
            params={{ transactionOnly: "true" }}
            value={account?.value ?? null}
            label={account?.label}
            disabled={disabled}
            placeholder="Type account code or name"
            onSelect={setAccount}
          />
        </div>
        <div className="form-group">
          <label htmlFor="vl-debit">Debit</label>
          <input
            id="vl-debit"
            className="form-control"
            inputMode="decimal"
            disabled={disabled || side !== "debit"}
            value={side === "debit" ? amount : ""}
            onChange={(e) => MONEY_INPUT.test(e.target.value) && setAmount(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label htmlFor="vl-credit">Credit</label>
          <input
            id="vl-credit"
            className="form-control"
            inputMode="decimal"
            disabled={disabled || side !== "credit"}
            value={side === "credit" ? amount : ""}
            onChange={(e) => MONEY_INPUT.test(e.target.value) && setAmount(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label htmlFor="vl-narration">Narration</label>
          <input id="vl-narration" className="form-control" disabled={disabled} value={narration} onChange={(e) => setNarration(e.target.value)} />
        </div>
        <div className="form-group">
          <button type="button" className="btn btn-success" disabled={disabled || !account || !toNumber(amount)} onClick={add}>
            Add
          </button>
        </div>
      </div>

      <table className="grid" style={{ marginTop: GRID_MARGIN }}>
        <thead>
          <tr>
            <th>SL</th>
            <th>Account</th>
            <th>Narration</th>
            <th className="num">Debit</th>
            <th className="num">Credit</th>
            <th aria-label="Remove" />
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 && (
            <tr>
              <td colSpan={6}>No lines yet. Pick an account, type the amount and press Add.</td>
            </tr>
          )}
          {lines.map((l, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>{l.account ? `${l.account.code ?? ""} ${l.account.name ?? ""}`.trim() : String(l.accountId)}</td>
              <td>{l.narration}</td>
              <td className="num">{toNumber(l.debit) ? formatMoney(l.debit) : ""}</td>
              <td className="num">{toNumber(l.credit) ? formatMoney(l.credit) : ""}</td>
              <td>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Remove line ${i + 1}`}
                  disabled={disabled}
                  onClick={() => onChange({ ...values, lines: lines.filter((_, j) => j !== i) })}
                >
                  <TrashIcon />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan={3}>Total {balanced ? "" : "(debit and credit must be equal)"}</th>
            <th className="num">{formatMoney(t.debit)}</th>
            <th className="num">{formatMoney(t.credit)}</th>
            <th />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

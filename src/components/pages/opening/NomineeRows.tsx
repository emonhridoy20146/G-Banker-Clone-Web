"use client";

import type { FormExtraProps } from "@/config/types";
import { sumMoney } from "@/lib/format";
import type { Row } from "@/lib/util";

interface Nominee extends Row {
  name?: string;
  fatherName?: string;
  relation?: string;
  address?: string;
  allocation?: string | number;
  _selected?: boolean;
}

const COLUMNS: [keyof Nominee, string][] = [
  ["name", "Nominee Name"],
  ["fatherName", "Father's Name"],
  ["relation", "Relation"],
  ["address", "Address"],
  ["allocation", "Alocation (%)"],
];

export function nomineeProblem(values: Row): string | null {
  const rows = (values.nominees as Nominee[] | undefined) ?? [];
  if (rows.length === 0) return null;
  if (rows.some((r) => !r.name)) return "Every nominee row needs a Nominee Name.";
  const total = sumMoney(rows.map((r) => r.allocation));
  return Math.abs(total - 100) > 0.001 ? `Nominee allocation must total 100 % (now ${total} %).` : null;
}

/** Nominee rows of "Add SavingsAccount": `+` adds a row, the bin deletes ticked rows, allocations total 100. */
export function NomineeRows({ values, onChange, disabled }: FormExtraProps) {
  const rows = (values.nominees as Nominee[] | undefined) ?? [];
  const set = (next: Nominee[]) => onChange({ ...values, nominees: next });
  const update = (i: number, key: keyof Nominee, value: unknown) => set(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  const total = sumMoney(rows.map((r) => r.allocation));

  return (
    <div style={{ margin: "8px 0 18px" }}>
      <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
        <button
          type="button"
          className="btn btn-success btn-xs"
          aria-label="Add nominee"
          disabled={disabled}
          onClick={() => set([...rows, { allocation: rows.length ? "0" : "100" }])}
        >
          +
        </button>
        <button
          type="button"
          className="btn btn-danger btn-xs"
          aria-label="Delete ticked nominees"
          disabled={disabled || !rows.some((r) => r._selected)}
          onClick={() => set(rows.filter((r) => !r._selected))}
        >
          🗑
        </button>
      </div>
      <div className="grid-scroll">
        <table className="grid">
          <thead>
            <tr>
              <th>Select</th>
              {COLUMNS.map(([, label]) => (
                <th key={label}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td className="empty" colSpan={COLUMNS.length + 1}>
                  No nominee added.
                </td>
              </tr>
            )}
            {rows.map((row, i) => (
              <tr key={i}>
                <td className="center">
                  <input type="checkbox" aria-label={`Select nominee ${i + 1}`} disabled={disabled} checked={!!row._selected} onChange={(e) => update(i, "_selected", e.target.checked)} />
                </td>
                {COLUMNS.map(([key, label]) => (
                  <td key={label}>
                    <input
                      className="form-control"
                      aria-label={`${label} ${i + 1}`}
                      disabled={disabled}
                      inputMode={key === "allocation" ? "decimal" : undefined}
                      value={String(row[key] ?? "")}
                      onChange={(e) => {
                        if (key === "allocation" && !/^\d*\.?\d*$/.test(e.target.value)) return;
                        update(i, key, e.target.value);
                      }}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr>
                <td colSpan={COLUMNS.length}>Total</td>
                <td className="num">{total}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

/** Drops the UI-only `_selected` flag before sending. */
export function cleanNominees(body: Row): Row {
  const rows = (body.nominees as Nominee[] | undefined) ?? [];
  return { ...body, nominees: rows.map(({ _selected, ...rest }) => (void _selected, rest)) };
}

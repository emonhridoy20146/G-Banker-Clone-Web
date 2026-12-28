"use client";

import type { FormExtraProps } from "@/config/types";
import type { Row } from "@/lib/util";

const GROUPS = [
  ["self", "Self Employment"],
  ["wage", "Wage Employment"],
] as const;
const CELLS = [
  ["FullMale", "Full Time", "Male"],
  ["FullFemale", "Full Time", "Female"],
  ["PartMale", "Part time", "Male"],
  ["PartFemale", "Part time", "Female"],
] as const;

/** "Employment Details" grid of the loan proposal: eight whole numbers under `employment`. */
export function EmploymentTable({ values, onChange, disabled }: FormExtraProps) {
  const employment = (values.employment ?? {}) as Row;
  const set = (key: string, raw: string) => {
    if (!/^\d*$/.test(raw)) return;
    onChange({ ...values, employment: { ...employment, [key]: raw === "" ? null : Number(raw) } });
  };
  return (
    <div style={{ maxWidth: 620, margin: "4px 0 20px" }}>
      <table className="grid">
        <thead>
          <tr>
            <th colSpan={4} className="center">
              Employment Details
            </th>
          </tr>
        </thead>
        {GROUPS.map(([prefix, title]) => (
          <tbody key={prefix}>
            <tr>
              <td colSpan={4} className="center" style={{ background: "#d9e8f5", fontWeight: 700 }}>
                {title}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="center">
                Full Time
              </td>
              <td colSpan={2} className="center">
                Part time
              </td>
            </tr>
            <tr>
              {CELLS.map(([, , sex], i) => (
                <td key={i} className="center">
                  {sex}
                </td>
              ))}
            </tr>
            <tr>
              {CELLS.map(([suffix, time, sex]) => {
                const key = `${prefix}${suffix}`;
                return (
                  <td key={key}>
                    <input
                      className="form-control"
                      aria-label={`${title} ${time} ${sex}`}
                      inputMode="numeric"
                      disabled={disabled}
                      value={employment[key] === null || employment[key] === undefined ? "" : String(employment[key])}
                      onChange={(e) => set(key, e.target.value)}
                    />
                  </td>
                );
              })}
            </tr>
          </tbody>
        ))}
      </table>
    </div>
  );
}

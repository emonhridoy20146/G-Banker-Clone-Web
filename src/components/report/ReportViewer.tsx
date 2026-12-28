import { formatDate, formatMoney } from "@/lib/format";
import type { Row } from "@/lib/util";

export interface ReportColumn {
  key: string;
  label: string;
  align?: "left" | "right" | "center";
  type?: "text" | "money" | "date" | "int";
  children?: ReportColumn[];
}

export interface ReportGroup {
  label?: string;
  rows: Row[];
  totals?: Row;
  totalLabel?: string;
}

export interface ReportResult {
  title: string;
  header?: { organization?: string; office?: string; lines?: string[]; printDate?: string };
  columns: ReportColumn[];
  groups?: ReportGroup[];
  rows?: Row[];
  totals?: Row;
  signatures?: string[];
}

function leaves(columns: ReportColumn[]): ReportColumn[] {
  return columns.flatMap((col) => (col.children?.length ? col.children : [col]));
}

function cell(col: ReportColumn, row: Row): string {
  const v = row[col.key];
  if (v === null || v === undefined) return "";
  if (col.type === "money") return formatMoney(v);
  if (col.type === "date") return formatDate(v);
  return String(v);
}

function isNumeric(col: ReportColumn): boolean {
  return col.align === "right" || col.type === "money" || col.type === "int";
}

function TotalRow({ cols, totals, label }: { cols: ReportColumn[]; totals: Row; label: string }) {
  const firstValue = cols.findIndex((col) => totals[col.key] !== undefined && totals[col.key] !== null);
  const span = firstValue <= 0 ? 1 : firstValue;
  return (
    <tr className="total">
      <td colSpan={span}>{label}</td>
      {cols.slice(span).map((col) => (
        <td key={col.key} className={isNumeric(col) ? "num" : undefined}>
          {cell(col, totals)}
        </td>
      ))}
    </tr>
  );
}

/** Printable report: organisation header, title, two-level column header, groups with totals, signature lines. */
export function ReportViewer({ report }: { report: ReportResult }) {
  const cols = leaves(report.columns);
  const twoLevels = report.columns.some((col) => col.children?.length);
  const groups: ReportGroup[] = report.groups ?? [{ rows: report.rows ?? [] }];
  const empty = groups.every((g) => g.rows.length === 0);
  const header = report.header ?? {};

  return (
    <div className="report-sheet">
      {header.organization && <h3>{header.organization}</h3>}
      {header.office && <div className="text-center" style={{ fontSize: 11 }}>Office : {header.office}</div>}
      <h4>{report.title}</h4>
      <div className="report-meta">
        <div>
          {header.lines?.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
        <div>Print Date : {formatDate(header.printDate)}</div>
      </div>
      <table className="report-table">
        <thead>
          <tr>
            {report.columns.map((col) => (
              <th key={col.key} colSpan={col.children?.length || 1} rowSpan={twoLevels && !col.children?.length ? 2 : 1}>
                {col.label}
              </th>
            ))}
          </tr>
          {twoLevels && (
            <tr>
              {report.columns.flatMap((col) => (col.children ?? []).map((child) => <th key={child.key}>{child.label}</th>))}
            </tr>
          )}
        </thead>
        <tbody>
          {empty && (
            <tr>
              <td colSpan={cols.length} className="text-center">
                No data available!
              </td>
            </tr>
          )}
          {groups.map((group, gi) => (
            <ReportGroupRows key={group.label ?? gi} group={group} cols={cols} />
          ))}
          {report.totals && Object.keys(report.totals).length > 0 && <TotalRow cols={cols} totals={report.totals} label="Grand Total" />}
        </tbody>
      </table>
      {report.signatures && report.signatures.length > 0 && (
        <div className="report-signs">
          {report.signatures.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function ReportGroupRows({ group, cols }: { group: ReportGroup; cols: ReportColumn[] }) {
  return (
    <>
      {group.label && (
        <tr className="group">
          <td colSpan={cols.length}>{group.label}</td>
        </tr>
      )}
      {group.rows.map((row, i) => (
        <tr key={i}>
          {cols.map((col) => (
            <td key={col.key} className={isNumeric(col) ? "num" : col.align === "center" ? "text-center" : undefined}>
              {cell(col, row)}
            </td>
          ))}
        </tr>
      ))}
      {group.totals && Object.keys(group.totals).length > 0 && <TotalRow cols={cols} totals={group.totals} label={group.totalLabel ?? "Total"} />}
    </>
  );
}

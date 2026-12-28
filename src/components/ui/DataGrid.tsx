"use client";

import type { ReactNode } from "react";
import type { ColumnDef } from "@/config/types";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { getPath, type Row } from "@/lib/util";

export interface SortState {
  key: string;
  order: "asc" | "desc";
}

export function renderCell(col: ColumnDef, row: Row, index: number, offset = 0): ReactNode {
  if (col.render) return col.render(row, index);
  if (col.type === "sl") return offset + index + 1;
  const value = getPath(row, col.key);
  switch (col.type) {
    case "money":
      return formatMoney(value);
    case "date":
      return formatDate(value);
    case "datetime":
      return formatDateTime(value);
    case "bool": {
      const [yes, no] = col.labels ?? ["Yes", "No"];
      return value === null || value === undefined ? "" : value ? yes : no;
    }
    case "image":
      // eslint-disable-next-line @next/next/no-img-element -- remote API images of unknown size
      return typeof value === "string" && value ? <img className="thumb" src={value} alt="" /> : <span className="thumb" />;
    default:
      if (value === null || value === undefined) return "";
      if (typeof value === "object") {
        const o = value as Row;
        return String(o.name ?? o.code ?? "");
      }
      return String(value);
  }
}

function cellClass(col: ColumnDef): string | undefined {
  if (col.align === "right" || col.type === "money") return "num";
  if (col.align === "center" || col.type === "image") return "center";
  return undefined;
}

interface Props {
  columns: ColumnDef[];
  rows: Row[];
  loading?: boolean;
  sort?: SortState | null;
  onSort?: (sort: SortState) => void;
  /** Row number of the first row minus one (for SL columns on later pages). */
  offset?: number;
  rowKey?: (row: Row, index: number) => string | number;
  footer?: ReactNode;
}

/** The reference's blue-header grid. Paging lives in `Pager`. */
export function DataGrid({ columns, rows, loading, sort, onSort, offset = 0, rowKey, footer }: Props) {
  return (
    <div className="grid-scroll">
      <table className="grid">
        <thead>
          <tr>
            {columns.map((col) => {
              const sortable = !!onSort && col.sortable !== false && !col.render && col.type !== "sl" && col.type !== "image";
              const dir = sort?.key === col.key ? sort.order : undefined;
              return (
                <th
                  key={col.key}
                  className={[cellClass(col), sortable && "sortable"].filter(Boolean).join(" ") || undefined}
                  aria-sort={dir ? (dir === "asc" ? "ascending" : "descending") : undefined}
                  onClick={sortable ? () => onSort({ key: col.key, order: dir === "asc" ? "desc" : "asc" }) : undefined}
                >
                  {col.label}
                  {sortable && (
                    <span className={dir ? `sort ${dir}` : "sort"}>
                      <i className="up" />
                      <i className="down" />
                    </span>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td className="empty" colSpan={columns.length}>
                {loading ? "Loading…" : "No data available!"}
              </td>
            </tr>
          )}
          {rows.map((row, i) => (
            <tr key={rowKey ? rowKey(row, i) : ((row.id as number | undefined) ?? i)}>
              {columns.map((col) => (
                <td key={col.key} className={cellClass(col)}>
                  {renderCell(col, row, i, offset)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && <tfoot>{footer}</tfoot>}
      </table>
    </div>
  );
}

interface PagerProps {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  sizes?: number[];
}

function pageWindow(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: (number | "…")[] = [];
  const add = (n: number | "…") => out[out.length - 1] !== n && out.push(n);
  for (let n = 1; n <= pages; n++) {
    if (n <= 2 || n > pages - 2 || Math.abs(n - page) <= 1) add(n);
    else add("…");
  }
  return out;
}

/** `<< < 1 2 > >>  Go to page  Row count  Showing 1-10 of N` */
export function Pager({ page, pageSize, total, onPage, onPageSize, sizes = [5, 10, 20, 25, 50, 100, 500] }: PagerProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const allSizes = sizes.includes(pageSize) ? sizes : [...sizes, pageSize].sort((a, b) => a - b);
  return (
    <>
      <div className="pager">
        <span className="pages">
          <button type="button" disabled={page <= 1} onClick={() => onPage(1)} aria-label="First page">
            {"<<"}
          </button>
          <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
            {"<"}
          </button>
          {pageWindow(page, pages).map((n, i) =>
            n === "…" ? (
              <button type="button" key={`gap-${i}`} disabled>
                …
              </button>
            ) : (
              <button type="button" key={n} className={n === page ? "current" : undefined} onClick={() => onPage(n)}>
                {n}
              </button>
            ),
          )}
          <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
            {">"}
          </button>
          <button type="button" disabled={page >= pages} onClick={() => onPage(pages)} aria-label="Last page">
            {">>"}
          </button>
        </span>
        <label>
          Go to page:{" "}
          <select value={page} onChange={(e) => onPage(Number(e.target.value))}>
            {Array.from({ length: pages }, (_, i) => (
              <option key={i + 1}>{i + 1}</option>
            ))}
          </select>
        </label>
        <label>
          Row count:{" "}
          <select value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))}>
            {allSizes.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      {total > 0 && (
        <div className="showing">
          Showing {from}-{to} of {total}
        </div>
      )}
    </>
  );
}

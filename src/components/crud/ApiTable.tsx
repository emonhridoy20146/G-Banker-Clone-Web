"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef, FieldDef } from "@/config/types";
import { DataGrid, Pager, type SortState } from "@/components/ui/DataGrid";
import { FieldInput } from "@/components/ui/Field";
import { Alert } from "@/components/ui/PageFrame";
import type { ListMeta, Params } from "@/lib/api";
import { useSession } from "@/lib/auth";
import type { Option } from "@/lib/options";
import { useApi } from "@/lib/useApi";
import { setPath, type Row } from "@/lib/util";
import { defaultValues } from "./FormSections";

interface Applied {
  filterBy: string;
  q: string;
  filters: Row;
}

export interface ApiTableProps {
  /** List endpoint (`members?status=pending`). */
  path: string;
  columns: ColumnDef[];
  query?: Record<string, string | number | boolean>;
  filterBy?: Option[];
  search?: { label?: string; placeholder?: string };
  filters?: FieldDef[];
  pageSize?: number;
  /** Change to reload (after a row action). */
  reloadKey?: number;
  /** Do not load until the filter row has been submitted once. */
  waitForSearch?: boolean;
  /** Extra buttons at the end of the filter row. */
  filterButtons?: ReactNode;
  footer?: (rows: Row[]) => ReactNode;
  rowKey?: (row: Row, index: number) => string | number;
}

/** Filter row + server-paged grid + pager: the list part of almost every reference screen. */
export function ApiTable(props: ApiTableProps) {
  const { path, columns, query, filterBy, search, filters, pageSize: initialSize = 10, reloadKey = 0, waitForSearch } = props;
  const { me } = useSession();
  const initialFilters = useMemo(() => defaultValues(filters ?? [], me), [filters, me]);
  const [draft, setDraft] = useState<Applied>({ filterBy: "", q: "", filters: initialFilters });
  const [applied, setApplied] = useState<Applied | null>(waitForSearch ? null : draft);
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(initialSize);
  const [sort, setSort] = useState<SortState | null>(null);

  const params: Params = applied
    ? {
        ...query,
        ...(applied.filters as Params),
        page: pageNo,
        pageSize,
        sort: sort?.key,
        order: sort?.order,
        filterBy: applied.filterBy || undefined,
        q: applied.q || undefined,
      }
    : {};
  const { body, error, loading } = useApi<{ data: Row[]; meta?: ListMeta }>(applied ? path : null, params, reloadKey);
  const rows = body?.data ?? [];
  const total = body?.meta?.total ?? rows.length;
  const hasFilterRow = !!filterBy || !!search || !!filters?.length;

  return (
    <>
      {error && <Alert kind="danger">{error.message}</Alert>}
      {hasFilterRow && (
        <form
          className="filter-row"
          onSubmit={(e) => {
            e.preventDefault();
            setApplied(draft);
            setPageNo(1);
          }}
        >
          {filters?.map((field) => (
            <div className="form-group" key={field.key}>
              <label>{field.label}</label>
              <FieldInput
                field={field}
                values={draft.filters}
                onChange={(v) => setDraft((d) => ({ ...d, filters: setPath(d.filters, field.key, v) }))}
              />
            </div>
          ))}
          {filterBy && (
            <>
              <span className="inline-label">Filter By:</span>
              <div className="form-group wide">
                <select
                  className="form-control"
                  aria-label="Filter By"
                  value={draft.filterBy}
                  onChange={(e) => setDraft((d) => ({ ...d, filterBy: e.target.value }))}
                >
                  <option value="">View All</option>
                  {filterBy.map((o) => (
                    <option key={String(o.value)} value={String(o.value)}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
          {(filterBy || search) && (
            <div className="form-group wide">
              {search?.label && <label>{search.label}</label>}
              <input
                className="form-control"
                aria-label="Search text"
                placeholder={search?.placeholder ?? "Type Search Text"}
                value={draft.q}
                onChange={(e) => setDraft((d) => ({ ...d, q: e.target.value }))}
              />
            </div>
          )}
          <button type="submit" className="btn btn-primary">
            Search
          </button>
          {props.filterButtons}
        </form>
      )}
      <div className="grid-wrap">
        <DataGrid
          columns={columns}
          rows={rows}
          loading={loading}
          sort={sort}
          onSort={(s) => {
            setSort(s);
            setPageNo(1);
          }}
          offset={(pageNo - 1) * pageSize}
          footer={props.footer?.(rows)}
          rowKey={props.rowKey}
        />
        <Pager
          page={pageNo}
          pageSize={pageSize}
          total={total}
          onPage={setPageNo}
          onPageSize={(s) => {
            setPageSize(s);
            setPageNo(1);
          }}
        />
      </div>
    </>
  );
}

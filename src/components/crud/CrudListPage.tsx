"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ColumnDef, CrudPage } from "@/config/types";
import { DataGrid, Pager, type SortState } from "@/components/ui/DataGrid";
import { FieldInput } from "@/components/ui/Field";
import { EditIcon, TrashIcon } from "@/components/ui/Icons";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { api, errorMessage, type ListMeta, type Params } from "@/lib/api";
import { useCanWrite, useSession } from "@/lib/auth";
import { useApi } from "@/lib/useApi";
import { setPath, type Row } from "@/lib/util";
import { defaultValues } from "./FormSections";

interface Applied {
  filterBy: string;
  q: string;
  filters: Row;
}

export function CrudListPage({ page }: { page: CrudPage }) {
  const { list, form } = page;
  const { me } = useSession();
  const canWrite = useCanWrite(page.route);

  const initialFilters = useMemo(() => defaultValues(list.filters ?? [], me), [list.filters, me]);
  const [draft, setDraft] = useState<Applied>({ filterBy: "", q: "", filters: initialFilters });
  const [applied, setApplied] = useState<Applied>(draft);
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(list.pageSize ?? 10);
  const [sort, setSort] = useState<SortState | null>(null);
  const [message, setMessage] = useState<{ kind: "danger" | "success"; text: string } | null>(null);

  const params: Params = {
    ...list.query,
    ...(applied.filters as Params),
    page: pageNo,
    pageSize,
    sort: sort?.key,
    order: sort?.order,
    filterBy: applied.filterBy || undefined,
    q: applied.q || undefined,
  };
  const { body, error, loading, reload } = useApi<{ data: Row[]; meta?: ListMeta }>(page.api, params);
  const rows = body?.data ?? [];
  const total = body?.meta?.total ?? rows.length;

  const search = () => {
    setApplied(draft);
    setPageNo(1);
  };

  const remove = async (row: Row) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    setMessage(null);
    try {
      await api.del(`${page.api.split("?")[0]}/${row.id}`);
      setMessage({ kind: "success", text: "Deleted successfully." });
      reload();
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    }
  };

  const showEdit = !!form && list.canEdit !== false && canWrite;
  const showDelete = list.canDelete !== false && canWrite;
  const columns: ColumnDef[] = [
    ...list.columns,
    ...(showEdit
      ? [
          {
            key: "__edit",
            label: "Edit",
            align: "center" as const,
            render: (row: Row) => (
              <Link className="icon-btn" href={`${page.route}/${row.id}/edit`} aria-label="Edit" title="Edit">
                <EditIcon />
              </Link>
            ),
          },
        ]
      : []),
    ...(showDelete
      ? [
          {
            key: "__delete",
            label: "Delete",
            align: "center" as const,
            render: (row: Row) => (
              <button type="button" className="icon-btn" aria-label="Delete" title="Delete" onClick={() => remove(row)}>
                <TrashIcon />
              </button>
            ),
          },
        ]
      : []),
  ];

  const hasFilterRow = !!list.filterBy || !!list.search || !!list.filters?.length;
  const addLabel = list.addLabel === undefined ? "Add New" : list.addLabel;

  return (
    <PageFrame
      title={list.title}
      crumbs={page.crumbs}
      actions={
        form && addLabel && canWrite ? (
          <Link className="btn btn-info btn-sm" href={`${page.route}/new`}>
            {addLabel}
          </Link>
        ) : null
      }
    >
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      {error && <Alert kind="danger">{error.message}</Alert>}

      {hasFilterRow && (
        <form
          className="filter-row"
          onSubmit={(e) => {
            e.preventDefault();
            search();
          }}
        >
          {list.filters?.map((f) => (
            <div className="form-group" key={f.key}>
              <label>{f.label}</label>
              <FieldInput
                field={f}
                values={draft.filters}
                onChange={(v) => setDraft((d) => ({ ...d, filters: setPath(d.filters, f.key, v) }))}
              />
            </div>
          ))}
          {list.filterBy && (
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
                  {list.filterBy.map((o) => (
                    <option key={String(o.value)} value={String(o.value)}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
          {(list.filterBy || list.search) && (
            <div className="form-group wide">
              {list.search?.label && <label>{list.search.label}</label>}
              <input
                className="form-control"
                aria-label="Search text"
                placeholder={list.search?.placeholder ?? "Type Search Text"}
                value={draft.q}
                onChange={(e) => setDraft((d) => ({ ...d, q: e.target.value }))}
              />
            </div>
          )}
          <button type="submit" className="btn btn-primary">
            Search
          </button>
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

      {list.reportButtons && (
        <div className="below-grid">
          {list.reportButtons.map((b) => (
            <Link key={b.report} className="btn btn-default btn-sm" href={`/reports/open/${b.report}`}>
              {b.label}
            </Link>
          ))}
        </div>
      )}
    </PageFrame>
  );
}

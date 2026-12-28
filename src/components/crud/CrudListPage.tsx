"use client";

import Link from "next/link";
import { useState } from "react";
import type { ColumnDef, CrudPage } from "@/config/types";
import { EditIcon, TrashIcon } from "@/components/ui/Icons";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite } from "@/lib/auth";
import type { Row } from "@/lib/util";
import { ApiTable } from "./ApiTable";

export function editColumn(href: (row: Row) => string): ColumnDef {
  return {
    key: "__edit",
    label: "Edit",
    align: "center",
    render: (row) => (
      <Link className="icon-btn" href={href(row)} aria-label="Edit" title="Edit">
        <EditIcon />
      </Link>
    ),
  };
}

export function deleteColumn(onDelete: (row: Row) => void): ColumnDef {
  return {
    key: "__delete",
    label: "Delete",
    align: "center",
    render: (row) => (
      <button type="button" className="icon-btn" aria-label="Delete" title="Delete" onClick={() => onDelete(row)}>
        <TrashIcon />
      </button>
    ),
  };
}

export function CrudListPage({ page }: { page: CrudPage }) {
  const { list, form } = page;
  const canWrite = useCanWrite(page.route);
  const [reloadKey, setReloadKey] = useState(0);
  const [message, setMessage] = useState<{ kind: "danger" | "success"; text: string } | null>(null);
  const [path, queryString] = page.api.split("?");
  const query = { ...Object.fromEntries(new URLSearchParams(queryString ?? "")), ...list.query };

  const remove = async (row: Row) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    setMessage(null);
    try {
      await api.del(`${path}/${row.id}`);
      setMessage({ kind: "success", text: "Deleted successfully." });
      setReloadKey((k) => k + 1);
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    }
  };

  const runAction = async (action: { label: string; post: string; confirm?: string }) => {
    if (action.confirm && !window.confirm(action.confirm)) return;
    setMessage(null);
    try {
      const result = await api.post<{ message?: string } | undefined>(action.post);
      setMessage({ kind: "success", text: result?.message ?? `${action.label} completed.` });
      setReloadKey((k) => k + 1);
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    }
  };

  const columns: ColumnDef[] = [
    ...list.columns,
    ...(form && list.canEdit !== false && canWrite ? [editColumn((row) => `${page.route}/${row.id}/edit`)] : []),
    ...(list.canDelete !== false && canWrite ? [deleteColumn(remove)] : []),
  ];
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
      <ApiTable
        path={path}
        query={query}
        columns={columns}
        filterBy={list.filterBy}
        search={list.search}
        filters={list.filters}
        pageSize={list.pageSize}
        reloadKey={reloadKey}
      />
      {(list.reportButtons || (list.actions && canWrite)) && (
        <div className="below-grid">
          {canWrite &&
            list.actions?.map((a) => (
              <button key={a.label} type="button" className="btn btn-default btn-sm" onClick={() => runAction(a)}>
                {a.label}
              </button>
            ))}
          {list.reportButtons?.map((b) => (
            <Link key={b.report} className="btn btn-default btn-sm" href={`/reports/open/${b.report}`}>
              {b.label}
            </Link>
          ))}
        </div>
      )}
    </PageFrame>
  );
}

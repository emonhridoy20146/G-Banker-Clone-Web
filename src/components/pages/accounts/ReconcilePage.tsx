"use client";

import { useState } from "react";
import { ApiTable } from "@/components/crud/ApiTable";
import { deleteColumn } from "@/components/crud/CrudListPage";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { c, dateRange, f, opt } from "@/config/helpers";
import type { ColumnDef } from "@/config/types";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite } from "@/lib/auth";
import type { Row } from "@/lib/util";

const ROUTE = "/accounts/reconcile";

/** Reconcile Entries: tick vouchers and Send them to the upper office; the receiving office marks them Received. */
export function ReconcilePage() {
  const canWrite = useCanWrite(ROUTE);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await work();
      setMessage({ kind: "success", text: done });
      setPicked(new Set());
      setReloadKey((k) => k + 1);
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const toggle = (id: number) =>
    setPicked((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const columns: ColumnDef[] = [
    {
      key: "__pick",
      label: "",
      align: "center",
      render: (row: Row) => (
        <input type="checkbox" aria-label={`Select voucher ${row.voucherNo}`} disabled={!canWrite} checked={picked.has(row.id as number)} onChange={() => toggle(row.id as number)} />
      ),
    },
    c("voucherNo", "Voucher No"),
    c("trxDate", "Trx Date", "date"),
    c("transactionType", "Type"),
    c("purpose", "Purpose"),
    c("description", "Description"),
    c("reference", "Reference"),
    c("debit", "Debit", "money"),
    c("credit", "Credit", "money"),
    c("isAuto", "Auto Voucher", "bool"),
    ...(canWrite
      ? [
          deleteColumn((row: Row) => {
            if (window.confirm(`Delete voucher ${row.voucherNo}?`)) void run(() => api.del(`vouchers/${row.id}`), "Voucher deleted.");
          }),
          {
            key: "__receive",
            label: "Received",
            render: (row: Row) =>
              row.receivedAt ? (
                <span>Received</span>
              ) : (
                <button type="button" className="btn btn-success btn-xs" disabled={busy} onClick={() => run(() => api.post(`vouchers/${row.id}/receive`, {}), "Voucher received.")}>
                  Received
                </button>
              ),
          },
        ]
      : []),
  ];

  return (
    <PageFrame title="Reconcile Entries" crumbs={["Reconcile", "Index"]}>
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      <ApiTable
        path="vouchers/reconcile"
        columns={columns}
        filters={[
          ...dateRange(),
          f.select("zoneId", "Select Zone", "offices?level=2", { emptyLabel: "View All" }),
          f.select("purpose", "Type Purpose", "lookups/recon-purpose", { emptyLabel: "View All" }),
          f.select("voucherType", "Type VoucherType", "lookups/voucher-types", { emptyLabel: "View All" }),
        ]}
        filterBy={[opt("voucherNo", "Voucher No"), opt("description", "Description")]}
        reloadKey={reloadKey}
      />
      {canWrite && (
        <div className="form-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || picked.size === 0}
            onClick={() => run(() => api.post("vouchers/reconcile/send", { voucherIds: [...picked] }), `${picked.size} voucher(s) sent.`)}
          >
            Send
          </button>
        </div>
      )}
    </PageFrame>
  );
}

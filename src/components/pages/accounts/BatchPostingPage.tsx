"use client";

import { useState } from "react";
import { DateInput } from "@/components/ui/DateInput";
import { TrashIcon } from "@/components/ui/Icons";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite, useSession } from "@/lib/auth";
import { formatMoney, sumMoney } from "@/lib/format";
import { useOptions } from "@/lib/options";
import { useApi } from "@/lib/useApi";
import type { Row } from "@/lib/util";

const ROUTE = "/accounts/batch-posting";
/** The reference shows the whole batch file on one page. */
const PAGE_SIZE = 350;

const EDITABLE: [string, string][] = [
  ["batchNo", "BatchNo"],
  ["trDate", "TRDate"],
  ["officeCode", "OfficeCode"],
  ["unitName", "UnitName"],
  ["accountHead", "AccountHead"],
  ["accountName", "AccountName"],
  ["voucherType", "VoucherType"],
  ["narration", "Narration"],
  ["credit", "Credit"],
  ["debit", "Debit"],
];
/** SL + editable cells + Action. */
const COLUMN_COUNT = EDITABLE.length + 2;

/** BatchPosting: pick a batch file, edit its rows in place, then Save changes (bulk upsert). */
export function BatchPostingPage() {
  const canWrite = useCanWrite(ROUTE);
  const { me } = useSession();
  const [date, setDate] = useState<string>(me?.businessDay.transactionDate ?? "");
  const [fileNo, setFileNo] = useState("");
  const [applied, setApplied] = useState<{ batchFileDate: string; batchFileNo: string } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [edits, setEdits] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  const files = useOptions("batch-postings/files", "batchFileDate", date, "batchFileDate");
  const { body, loading, error } = useApi<{ data: Row[] }>(applied ? "batch-postings" : null, applied ? { ...applied, pageSize: PAGE_SIZE } : undefined, reloadKey);

  const rows = edits ?? body?.data ?? [];
  const setRows = (next: Row[]) => setEdits(next);
  const update = (i: number, key: string, value: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));

  const save = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await api.put("batch-postings", { rows: rows.map((r) => ({ ...r, batchFileDate: applied?.batchFileDate, batchFileNo: applied?.batchFileNo })) });
      setMessage({ kind: "success", text: "Changes saved." });
      setEdits(null);
      setReloadKey((k) => k + 1);
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (i: number) => {
    const row = rows[i];
    if (!row.id) {
      setRows(rows.filter((_, j) => j !== i));
      return;
    }
    if (!window.confirm("Delete this row?")) return;
    try {
      await api.del(`batch-postings/${row.id}`);
      setRows(rows.filter((_, j) => j !== i));
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    }
  };

  return (
    <PageFrame title="BatchFileList" crumbs={["BatchPosting", "Index"]}>
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      {error && <Alert kind="danger">{error.message}</Alert>}
      <div className="filter-row">
        <div className="form-group">
          <label htmlFor="bp-date">BatchFileDate</label>
          <DateInput id="bp-date" value={date} onChange={(v) => setDate(v ?? "")} />
        </div>
        <div className="form-group">
          <label htmlFor="bp-file">BatchFileNo</label>
          <select id="bp-file" className="form-control" value={fileNo} onChange={(e) => setFileNo(e.target.value)}>
            <option value="">Please Select</option>
            {files.options.map((o) => (
              <option key={String(o.value)} value={String(o.value)}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEdits(null);
              setApplied({ batchFileDate: date, batchFileNo: fileNo });
            }}
          >
            Search
          </button>
        </div>
      </div>

      {applied && (
        <>
          {canWrite && (
            <div className="form-actions">
              <button type="button" className="btn btn-success btn-sm" onClick={() => setRows([...rows, { trDate: applied.batchFileDate, debit: "0", credit: "0" }])}>
                Add
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled={busy || !edits} onClick={save}>
                Save changes
              </button>
              <button type="button" className="btn btn-default btn-sm" disabled={busy || !edits} onClick={() => setEdits(null)}>
                Cancel changes
              </button>
            </div>
          )}
          <div className="grid-scroll">
            <table className="grid">
              <thead>
                <tr>
                  <th>SL</th>
                  {EDITABLE.map(([, label]) => (
                    <th key={label}>{label}</th>
                  ))}
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading && !edits && (
                  <tr>
                    <td className="empty" colSpan={COLUMN_COUNT}>
                      Loading…
                    </td>
                  </tr>
                )}
                {!loading && rows.length === 0 && (
                  <tr>
                    <td className="empty" colSpan={COLUMN_COUNT}>
                      No data available!
                    </td>
                  </tr>
                )}
                {rows.map((row, i) => (
                  <tr key={(row.id as number | undefined) ?? `new-${i}`}>
                    <td>{i + 1}</td>
                    {EDITABLE.map(([key, label]) => (
                      <td key={key}>
                        <input
                          className="form-control input-sm"
                          aria-label={`${label} row ${i + 1}`}
                          disabled={!canWrite}
                          value={String(row[key] ?? "")}
                          onChange={(e) => update(i, key, e.target.value)}
                        />
                      </td>
                    ))}
                    <td className="center">
                      {canWrite && (
                        <button type="button" className="icon-btn" aria-label={`Delete row ${i + 1}`} onClick={() => remove(i)}>
                          <TrashIcon />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th colSpan={EDITABLE.length - 1}>Total</th>
                  <th className="num">{formatMoney(sumMoney(rows.map((r) => r.credit)))}</th>
                  <th className="num">{formatMoney(sumMoney(rows.map((r) => r.debit)))}</th>
                  <th />
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </PageFrame>
  );
}

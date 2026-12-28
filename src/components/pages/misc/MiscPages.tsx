"use client";

import { useState } from "react";
import { DateInput } from "@/components/ui/DateInput";
import { TrashIcon } from "@/components/ui/Icons";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite, useSession } from "@/lib/auth";
import { useData } from "@/lib/useApi";
import type { Row } from "@/lib/util";

const JSON_INDENT = 2;
/** Tallest a setting box grows before it scrolls. */
const MAX_ROWS = 8;

type Notice = { kind: "success" | "danger"; text: string } | null;

interface Setting {
  key: string;
  value: unknown;
  description?: string;
}

/**
 * Help pages: each shows the link the organisation configured in Application Settings
 * (`help.links` → `{ manual, reportToolsManual, reportTools, memberPortal, mobileApp }`).
 */
export function helpPage(title: string, linkKey: string, what: string) {
  return function HelpPage() {
    const { data, loading } = useData<Setting[]>("settings");
    const links = (data?.find((s) => s.key === "help.links")?.value ?? {}) as Record<string, string>;
    const url = links[linkKey];
    return (
      <PageFrame title={title} crumbs={["Help", title]}>
        {loading && <p className="spinner-note">Loading…</p>}
        {!loading && url && (
          <p>
            <a className="btn btn-primary" href={url} target="_blank" rel="noopener noreferrer">
              Open {what}
            </a>
          </p>
        )}
        {!loading && !url && (
          <Alert kind="info">
            No {what} link is set up yet. An administrator can add it under Setup › Application Settings (key <code>help.links</code>, field <code>{linkKey}</code>).
          </Alert>
        )}
      </PageFrame>
    );
  };
}

/** Manage Day Initial: offices that started the chosen business day; Delete undoes a start with no transactions. */
export function ManageDayInitialPage() {
  const canWrite = useCanWrite("/process/day-initials");
  const { me } = useSession();
  const [date, setDate] = useState(me?.businessDay.transactionDate ?? "");
  const [applied, setApplied] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState<Notice>(null);
  const { data, loading, error } = useData<Row[]>(applied ? "process/day-initials" : null, applied ? { businessDate: applied } : undefined, reloadKey);

  const remove = async (row: Row) => {
    if (!window.confirm(`Undo the day start of ${(row.office as Row | undefined)?.name ?? row.officeName}?`)) return;
    setNotice(null);
    try {
      await api.del(`process/day-initials/${row.id}`);
      setNotice({ kind: "success", text: "Day start removed." });
      setReloadKey((k) => k + 1);
    } catch (e) {
      setNotice({ kind: "danger", text: errorMessage(e) });
    }
  };

  return (
    <PageFrame title="Manage Day Initial" crumbs={["Process", "DayInitial"]}>
      {error && <Alert kind="danger">{error.message}</Alert>}
      {notice && <Alert kind={notice.kind}>{notice.text}</Alert>}
      <div className="filter-row">
        <div className="form-group">
          <label htmlFor="mdi-date">BusinessDate</label>
          <DateInput id="mdi-date" value={date} onChange={(v) => setDate(v ?? "")} />
        </div>
        <div className="form-group">
          <button type="button" className="btn btn-primary" disabled={!date} onClick={() => setApplied(date)}>
            Search
          </button>
        </div>
      </div>
      {applied && (
        <table className="grid">
          <thead>
            <tr>
              <th>SI No</th>
              <th>Office Name</th>
              {canWrite && <th className="center">Delete</th>}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td className="empty" colSpan={3}>
                  Loading…
                </td>
              </tr>
            )}
            {!loading && (data ?? []).length === 0 && (
              <tr>
                <td className="empty" colSpan={3}>
                  No data available!
                </td>
              </tr>
            )}
            {(data ?? []).map((row, i) => (
              <tr key={String(row.id)}>
                <td>{i + 1}</td>
                <td>{String((row.office as Row | undefined)?.name ?? row.officeName ?? "")}</td>
                {canWrite && (
                  <td className="center">
                    <button type="button" className="icon-btn" aria-label="Delete" onClick={() => remove(row)}>
                      <TrashIcon />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </PageFrame>
  );
}

/** Application Settings: every key the backend exposes, edited as JSON or plain text. */
export function SettingsPage() {
  const canWrite = useCanWrite("/setup/settings");
  const [reloadKey, setReloadKey] = useState(0);
  const { data, loading, error } = useData<Setting[]>("settings", undefined, reloadKey);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<Notice>(null);

  const shown = (s: Setting) => drafts[s.key] ?? (typeof s.value === "string" ? s.value : JSON.stringify(s.value, null, JSON_INDENT));

  const save = async (s: Setting) => {
    const text = shown(s);
    let value: unknown = text;
    if (typeof s.value !== "string") {
      try {
        value = JSON.parse(text);
      } catch {
        setNotice({ kind: "danger", text: `${s.key}: the value is not valid JSON.` });
        return;
      }
    }
    setNotice(null);
    try {
      await api.put(`settings/${encodeURIComponent(s.key)}`, { value });
      setNotice({ kind: "success", text: `${s.key} saved.` });
      setDrafts((d) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== s.key)));
      setReloadKey((k) => k + 1);
    } catch (e) {
      setNotice({ kind: "danger", text: errorMessage(e) });
    }
  };

  return (
    <PageFrame title="Application Settings" crumbs={["Settings", "Index"]}>
      {error && <Alert kind="danger">{error.message}</Alert>}
      {notice && <Alert kind={notice.kind}>{notice.text}</Alert>}
      {loading && <p className="spinner-note">Loading…</p>}
      <table className="grid">
        <thead>
          <tr>
            <th>Key</th>
            <th>Value</th>
            {canWrite && <th />}
          </tr>
        </thead>
        <tbody>
          {(data ?? []).map((s) => (
            <tr key={s.key}>
              <td>
                <strong>{s.key}</strong>
                {s.description && <div className="help-block">{s.description}</div>}
              </td>
              <td>
                <textarea
                  className="form-control mono"
                  aria-label={s.key}
                  rows={Math.min(MAX_ROWS, shown(s).split("\n").length)}
                  disabled={!canWrite}
                  value={shown(s)}
                  onChange={(e) => setDrafts((d) => ({ ...d, [s.key]: e.target.value }))}
                />
              </td>
              {canWrite && (
                <td>
                  <button type="button" className="btn btn-primary btn-xs" disabled={drafts[s.key] === undefined} onClick={() => save(s)}>
                    Save
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </PageFrame>
  );
}

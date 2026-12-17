"use client";

import { useState } from "react";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite, useSession } from "@/lib/auth";
import { useOptions, type Option } from "@/lib/options";
import { useData } from "@/lib/useApi";

type Notice = { kind: "success" | "danger"; text: string } | null;

interface Account {
  id: number;
  code: string;
  name: string;
}

interface Filters {
  officeId: string;
  firstLevelId: string;
  secondLevelId: string;
  thirdLevelId: string;
}

function LevelSelect(props: { id: string; label: string; options: Option[]; value: string; onChange: (v: string) => void; empty?: string }) {
  return (
    <div className="form-group">
      <label htmlFor={props.id}>{props.label}</label>
      <select id={props.id} className="form-control" value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        <option value="">{props.empty ?? "SELECT ALL"}</option>
        {props.options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function AccountList(props: { title: string; rows: Account[]; picked: Set<number>; onPick: (ids: number[], on: boolean) => void }) {
  const all = props.rows.length > 0 && props.rows.every((r) => props.picked.has(r.id));
  return (
    <div className="map-list">
      <h4 className="section-title">{props.title}</h4>
      <div className="grid-scroll map-scroll">
        <table className="grid">
          <thead>
            <tr>
              <th className="center check-col">
                <input type="checkbox" aria-label={`Select all in ${props.title}`} checked={all} onChange={(e) => props.onPick(props.rows.map((r) => r.id), e.target.checked)} />
              </th>
              <th>SL</th>
              <th>Code</th>
              <th>AccChart Name</th>
            </tr>
          </thead>
          <tbody>
            {props.rows.length === 0 && (
              <tr>
                <td className="empty" colSpan={4}>
                  No data available!
                </td>
              </tr>
            )}
            {props.rows.map((r, i) => (
              <tr key={r.id}>
                <td className="center">
                  <input type="checkbox" aria-label={`${r.code} ${r.name}`} checked={props.picked.has(r.id)} onChange={(e) => props.onPick([r.id], e.target.checked)} />
                </td>
                <td>{i + 1}</td>
                <td>{r.code}</td>
                <td>{r.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const pickToggle = (cur: Set<number>, ids: number[], on: boolean) => {
  const changing = new Set(ids);
  const kept = [...cur].filter((id) => !changing.has(id));
  return new Set(on ? [...kept, ...ids] : kept);
};

/** "Set AccChart": choose an office and chart levels, View List, then move accounts between the two lists. */
export function AccountMappingPage() {
  const canWrite = useCanWrite("/setup/account-mapping");
  const { me } = useSession();
  const [filters, setFilters] = useState<Filters>({ officeId: me?.office.id ? String(me.office.id) : "", firstLevelId: "", secondLevelId: "", thirdLevelId: "" });
  const [applied, setApplied] = useState<Filters | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [pickedLeft, setPickedLeft] = useState<Set<number>>(new Set());
  const [pickedRight, setPickedRight] = useState<Set<number>>(new Set());
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const offices = useOptions("offices");
  const first = useOptions("acc-charts?level=1");
  const second = useOptions("acc-charts?level=2", "firstLevelId", filters.firstLevelId, "parentId");
  const third = useOptions("acc-charts?level=3", "secondLevelId", filters.secondLevelId, "parentId");
  const { data, loading, error } = useData<{ available: Account[]; assigned: Account[] }>(
    applied ? "office-account-map" : null,
    applied ? { ...applied } : undefined,
    reloadKey,
  );

  const move = async (method: "POST" | "DELETE", ids: Set<number>) => {
    if (!applied || ids.size === 0) return;
    setBusy(true);
    setNotice(null);
    try {
      const body = { officeId: Number(applied.officeId), accountIds: [...ids] };
      await (method === "POST" ? api.post("office-account-map", body) : api.del("office-account-map", body));
      setPickedLeft(new Set());
      setPickedRight(new Set());
      setReloadKey((k) => k + 1);
    } catch (e) {
      setNotice({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageFrame title="Set AccChart" crumbs={["AccountMapping", "Index"]}>
      {error && <Alert kind="danger">{error.message}</Alert>}
      {notice && <Alert kind={notice.kind}>{notice.text}</Alert>}
      <div className="filter-row">
        <LevelSelect id="am-office" label="Select Office *" options={offices.options} value={filters.officeId} empty="Please Select" onChange={(v) => setFilters({ ...filters, officeId: v })} />
        <LevelSelect
          id="am-first"
          label="First Level"
          options={first.options}
          value={filters.firstLevelId}
          onChange={(v) => setFilters({ ...filters, firstLevelId: v, secondLevelId: "", thirdLevelId: "" })}
        />
        <LevelSelect id="am-second" label="Second Level" options={second.options} value={filters.secondLevelId} onChange={(v) => setFilters({ ...filters, secondLevelId: v, thirdLevelId: "" })} />
        <LevelSelect id="am-third" label="Third Level" options={third.options} value={filters.thirdLevelId} onChange={(v) => setFilters({ ...filters, thirdLevelId: v })} />
        <div className="form-group">
          <button type="button" className="btn btn-warning" disabled={!filters.officeId} onClick={() => setApplied(filters)}>
            View List
          </button>
        </div>
      </div>
      {loading && <p className="spinner-note">Loading…</p>}
      {applied && data && (
        <div className="map-layout">
          <AccountList title="Available AccChart List" rows={data.available} picked={pickedLeft} onPick={(ids, on) => setPickedLeft((c) => pickToggle(c, ids, on))} />
          <div className="map-buttons">
            <button type="button" className="btn btn-success" disabled={!canWrite || busy || pickedLeft.size === 0} onClick={() => move("POST", pickedLeft)}>
              Add &gt;&gt;
            </button>
            <button type="button" className="btn btn-warning" disabled={!canWrite || busy || pickedRight.size === 0} onClick={() => move("DELETE", pickedRight)}>
              &lt;&lt; Remove
            </button>
          </div>
          <AccountList title="Assigned AccChart List" rows={data.assigned} picked={pickedRight} onPick={(ids, on) => setPickedRight((c) => pickToggle(c, ids, on))} />
        </div>
      )}
    </PageFrame>
  );
}

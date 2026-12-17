"use client";

import { useState } from "react";
import { ApiTable } from "@/components/crud/ApiTable";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { c, f, opt } from "@/config/helpers";
import type { ColumnDef } from "@/config/types";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite, useSession } from "@/lib/auth";
import { useOptions } from "@/lib/options";
import type { Row } from "@/lib/util";

interface Target {
  newOfficeId?: string;
  newCenterId?: string;
  newGroupId?: string;
}

interface Props {
  route: string;
  title: string;
  crumbs: string[];
  /** Selected-office mode (Transactions › Corrections): the new office is always the current one. */
  selectedOffice?: boolean;
}

function RowSelect(props: {
  label: string;
  source: string;
  value?: string;
  dependsOn?: string;
  parentValue?: string;
  disabled?: boolean;
  onChange: (v: string) => void;
}) {
  const { options, loading } = useOptions(props.source, props.dependsOn, props.parentValue);
  return (
    <select
      className="form-control input-sm"
      aria-label={props.label}
      value={props.value ?? ""}
      disabled={props.disabled || loading}
      onChange={(e) => props.onChange(e.target.value)}
    >
      <option value="">Please Select</option>
      {options.map((o) => (
        <option key={String(o.value)} value={String(o.value)}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/**
 * Member Transfer: filter members by samity/group/name, then pick New Office / New Samity /
 * New Group on each row and Save. Only rows with a full target are sent.
 */
export function MemberTransferPage({ route, title, crumbs, selectedOffice }: Props) {
  const canWrite = useCanWrite(route);
  const { me } = useSession();
  const currentOffice = me?.office.id ? String(me.office.id) : "";
  const [targets, setTargets] = useState<Record<string, Target>>({});
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [message, setMessage] = useState<{ kind: "success" | "danger"; text: string } | null>(null);

  const setTarget = (id: string, patch: Target) => setTargets((t) => ({ ...t, [id]: { ...t[id], ...patch } }));
  const officeOf = (id: string) => (selectedOffice ? currentOffice : targets[id]?.newOfficeId);

  const save = async () => {
    const rows = Object.entries(targets)
      .map(([memberId, t]) => ({ memberId: Number(memberId), newOfficeId: Number(officeOf(memberId)), newCenterId: Number(t.newCenterId), newGroupId: t.newGroupId ? Number(t.newGroupId) : null }))
      .filter((r) => r.newOfficeId && r.newCenterId);
    if (!rows.length) {
      setMessage({ kind: "danger", text: "Choose a New Office and New Samity for at least one member." });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await api.post("member-transfers", { rows });
      setMessage({ kind: "success", text: `${rows.length} member(s) transferred.` });
      setTargets({});
      setReloadKey((k) => k + 1);
    } catch (e) {
      setMessage({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const columns: ColumnDef[] = [
    c("office.name", "Office"),
    c("center.name", "Samity"),
    c("code", "Code"),
    c("name", "Member"),
    {
      key: "__office",
      label: "New Office",
      render: (row: Row) => {
        const id = String(row.id);
        return selectedOffice ? (
          <span>{me?.office.name}</span>
        ) : (
          <RowSelect
            label={`New office for ${row.name}`}
            source="offices"
            value={targets[id]?.newOfficeId}
            disabled={!canWrite}
            onChange={(v) => setTarget(id, { newOfficeId: v, newCenterId: "", newGroupId: "" })}
          />
        );
      },
    },
    {
      key: "__center",
      label: "New Samity",
      render: (row: Row) => {
        const id = String(row.id);
        return (
          <RowSelect
            label={`New samity for ${row.name}`}
            source="centers"
            dependsOn="officeId"
            parentValue={officeOf(id)}
            value={targets[id]?.newCenterId}
            disabled={!canWrite}
            onChange={(v) => setTarget(id, { newCenterId: v, newGroupId: "" })}
          />
        );
      },
    },
    {
      key: "__group",
      label: "New Group",
      render: (row: Row) => {
        const id = String(row.id);
        return (
          <RowSelect
            label={`New group for ${row.name}`}
            source="groups"
            dependsOn="centerId"
            parentValue={targets[id]?.newCenterId}
            value={targets[id]?.newGroupId}
            disabled={!canWrite}
            onChange={(v) => setTarget(id, { newGroupId: v })}
          />
        );
      },
    },
  ];

  return (
    <PageFrame title={title} crumbs={crumbs}>
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      <ApiTable
        path="member-transfers"
        columns={columns}
        filters={[f.select("centerId", "Samity Name", "centers", { emptyLabel: "View All" }), f.select("groupId", "Group Name", "groups", { dependsOn: "centerId", emptyLabel: "View All" })]}
        search={{ label: "Member Name", placeholder: "Member code or name" }}
        filterBy={[opt("name", "Member Name")]}
        reloadKey={reloadKey}
      />
      {canWrite && (
        <div className="form-actions">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={save}>
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      )}
    </PageFrame>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { catalog, type CatalogEntry } from "@/config/registry";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite } from "@/lib/auth";
import { useOptions } from "@/lib/options";
import { useData } from "@/lib/useApi";

/** Organisation-level permissions are granted on depth-2 catalog entries (pages and sub-menus). */
const PAGE_DEPTH = 2;

type Notice = { kind: "success" | "danger"; text: string } | null;

function groupByMenu<T extends { menu: string }>(rows: T[]): [string, T[]][] {
  const groups = rows.reduce((map, row) => map.set(row.menu, [...(map.get(row.menu) ?? []), row]), new Map<string, T[]>());
  return [...groups.entries()];
}

/** "Organization Wise Role SetUp": tick the depth-2 pages the organisation uses, one section per menu. */
export function OrgPagesPage() {
  const canWrite = useCanWrite("/security/org-pages");
  const { data, loading, error } = useData<{ pageKeys: string[] }>("security/org-pages");
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [saving, setSaving] = useState(false);
  const selected = useMemo(() => picked ?? new Set(data?.pageKeys ?? []), [picked, data]);
  const sections = useMemo(() => groupByMenu(catalog.filter((e) => e.depth === PAGE_DEPTH)), []);

  const toggle = (keys: string[], on: boolean) => {
    const changing = new Set(keys);
    const kept = [...selected].filter((k) => !changing.has(k));
    setPicked(new Set(on ? [...kept, ...keys] : kept));
  };

  const save = async () => {
    setSaving(true);
    setNotice(null);
    try {
      await api.put("security/org-pages", { pageKeys: [...selected] });
      setNotice({ kind: "success", text: "Page permissions saved." });
    } catch (e) {
      setNotice({ kind: "danger", text: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  const saveButton = canWrite && (
    <div className="form-actions">
      <button type="button" className="btn btn-primary" disabled={saving || loading} onClick={save}>
        {saving ? "Saving…" : "Save"}
      </button>
    </div>
  );

  return (
    <PageFrame title="Organization Wise Role SetUp" crumbs={["OrganizationPage", "Index"]}>
      {error && <Alert kind="danger">{error.message}</Alert>}
      {notice && <Alert kind={notice.kind}>{notice.text}</Alert>}
      {saveButton}
      {sections.map(([menu, entries]) => (
        <PermissionSection
          key={menu}
          title={`Menu Name - ${menu}`}
          entries={entries}
          isOn={(k) => selected.has(k)}
          onToggle={toggle}
          disabled={!canWrite}
        />
      ))}
      {saveButton}
    </PageFrame>
  );
}

function PermissionSection(props: {
  title: string;
  entries: CatalogEntry[];
  isOn: (key: string) => boolean;
  onToggle: (keys: string[], on: boolean) => void;
  disabled: boolean;
}) {
  const keys = props.entries.map((e) => e.key);
  const all = keys.every(props.isOn);
  return (
    <section className="perm-section">
      <h4 className="section-title">{props.title}</h4>
      <div className="grid-scroll">
        <table className="grid">
          <thead>
            <tr>
              <th className="center check-col">
                <input type="checkbox" aria-label={`Select all in ${props.title}`} checked={all} disabled={props.disabled} onChange={(e) => props.onToggle(keys, e.target.checked)} />
              </th>
              <th>Page Name</th>
            </tr>
          </thead>
          <tbody>
            {props.entries.map((e) => (
              <tr key={e.key}>
                <td className="center">
                  <input type="checkbox" aria-label={e.name} checked={props.isOn(e.key)} disabled={props.disabled} onChange={(ev) => props.onToggle([e.key], ev.target.checked)} />
                </td>
                <td>{e.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

interface RolePermission {
  pageKey: string;
  name: string;
  menu: string;
  depth: number;
  selected: boolean;
  level: "readonly" | "full";
}

/** "Role Permission Setup": choose a role, tick pages and set Readonly / Full, Save. */
export function RolePermissionsPage() {
  const canWrite = useCanWrite("/security/role-permissions");
  const roles = useOptions("roles");
  const [roleId, setRoleId] = useState("");
  const { data, loading, error } = useData<RolePermission[]>(roleId ? `security/roles/${roleId}/permissions` : null);
  const [edits, setEdits] = useState<{ roleId: string; rows: RolePermission[] } | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [saving, setSaving] = useState(false);
  const rows = useMemo(() => (edits && edits.roleId === roleId ? edits.rows : (data ?? [])), [edits, roleId, data]);
  const sections = useMemo(() => groupByMenu(rows), [rows]);

  const change = (pageKey: string, patch: Partial<RolePermission>) =>
    setEdits({ roleId, rows: rows.map((r) => (r.pageKey === pageKey ? { ...r, ...patch } : r)) });

  const save = async () => {
    setSaving(true);
    setNotice(null);
    try {
      await api.put(`security/roles/${roleId}/permissions`, {
        permissions: rows.filter((r) => r.selected).map((r) => ({ pageKey: r.pageKey, level: r.level })),
      });
      setNotice({ kind: "success", text: "Role permissions saved." });
    } catch (e) {
      setNotice({ kind: "danger", text: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageFrame title="Role Permission Setup" crumbs={["RolePermission", "Index"]}>
      {error && <Alert kind="danger">{error.message}</Alert>}
      {notice && <Alert kind={notice.kind}>{notice.text}</Alert>}
      <div className="filter-row">
        <div className="form-group wide">
          <label htmlFor="rp-role">Security Role Name</label>
          <select id="rp-role" className="form-control" value={roleId} onChange={(e) => setRoleId(e.target.value)}>
            <option value="">Select Role</option>
            {roles.options.map((o) => (
              <option key={String(o.value)} value={String(o.value)}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        {canWrite && (
          <div className="form-group">
            <button type="button" className="btn btn-primary" disabled={!roleId || saving || loading} onClick={save}>
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        )}
      </div>
      {loading && <p className="spinner-note">Loading…</p>}
      {sections.map(([menu, entries]) => (
        <section key={menu} className="perm-section">
          <h4 className="section-title">Top Menu - {menu}</h4>
          <div className="grid-scroll">
            <table className="grid">
              <thead>
                <tr>
                  <th className="check-col">Select</th>
                  <th>Sub Name</th>
                  <th>Depth</th>
                  <th>Security Level</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((r) => (
                  <tr key={r.pageKey}>
                    <td className="center">
                      <input type="checkbox" aria-label={r.name} checked={r.selected} disabled={!canWrite} onChange={(e) => change(r.pageKey, { selected: e.target.checked })} />
                    </td>
                    <td>{r.name}</td>
                    <td>{r.depth}</td>
                    <td>
                      <select
                        className="form-control input-sm"
                        aria-label={`Security level for ${r.name}`}
                        value={r.level}
                        disabled={!canWrite}
                        onChange={(e) => change(r.pageKey, { level: e.target.value as RolePermission["level"] })}
                      >
                        <option value="readonly">Readonly</option>
                        <option value="full">Full</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </PageFrame>
  );
}

"use client";

import { useState, type ReactNode } from "react";
import { FormSections } from "@/components/crud/FormSections";
import { DataGrid } from "@/components/ui/DataGrid";
import { FieldInput } from "@/components/ui/Field";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { c, f, opt } from "@/config/helpers";
import type { ColumnDef, FieldDef } from "@/config/types";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite } from "@/lib/auth";
import { useData } from "@/lib/useApi";
import { setPath, type Row } from "@/lib/util";

interface Details {
  familyMembers: Row[];
  house: Row | null;
  land: Row | null;
  asset: Row | null;
  other: Row | null;
  /** Old panels, kept collapsed in the reference: free-form data per panel. */
  legacy?: Partial<Record<LegacyPanel, Row>>;
}

type LegacyPanel = "family" | "home" | "land" | "asset";

type Message = { kind: "success" | "danger"; text: string } | null;

/* ---------- field lists of the five "New" panels (02 §3.8) ---------- */

const familyFields: FieldDef[] = [
  f.text("name", "FamilyMemNames", { required: true }),
  f.int("age", "FamilyMemAges"),
  f.select("gender", "FamilyMemGenders", "lookups/gender"),
  f.select("relation", "FamilyMemRelationships", "lookups/relation"),
  f.select("occupation", "FamilyMemOccupations", "lookups/occupation"),
  f.bool("canWriteLetter", "Letter Writing", { span: 2 }),
  f.bool("canWriteAddress", "Address Writing", { span: 2 }),
  f.bool("finishedClassFive", "Finished Class Five", { span: 2 }),
  f.bool("droppedBeforeFive", "Drop Before Class Five", { span: 2 }),
  f.bool("studying", "Studying", { span: 2 }),
  f.bool("canSign", "Signature Ability", { span: 2 }),
  f.text("nationalId", "NationalId No"),
  f.text("mobile", "Mobile No"),
  f.select("maritalStatus", "Marital Status", "lookups/marital-status"),
  f.select("secondOccupation", "Second Occupation", "lookups/occupation"),
  f.bool("disabled", "Physical Disability"),
  f.text("socialSecurity", "Non-resident/Social Security"),
];

const yes = (v: unknown) => (v ? "Yes" : "No");
const familyColumns: ColumnDef[] = [
  c("name", "Name"),
  c("age", "AgeN"),
  c("gender", "GenderN"),
  c("relation", "Relation"),
  c("occupation", "Ocupation"),
  c("nationalId", "NID"),
  c("mobile", "MobileNo"),
  c("maritalStatus", "Marital Status"),
  c("secondOccupation", "OccU 2"),
  c("disabled", "Physical Disability", "text", { render: (r) => yes(r.disabled) }),
];

const WALLS = ["Pathkhari", "Bash", "Schan", "Paka", "Mati", "Tin", "Others"];
const ROOFS = ["Tin", "Schan", "Khar", "Tin and Schan", "Others"];
const LAND_TYPES = [
  ["landVita", "Land Vita"],
  ["landKrishi", "Land Krishi"],
  ["landBagan", "Land Bagan"],
  ["landPukur", "Land Pukur"],
  ["landOnabadi", "Land Onabadi"],
  ["landBondhokDeya", "Land Bondhok Deya"],
  ["landBorgaDeya", "Land Borga Deya"],
  ["landBondhokNeya", "Land Bondhok Neya"],
  ["landBorgaNeya", "Land Borga Neya"],
  ["khashLand", "Khash Land"],
];

const houseFields: FieldDef[] = [
  f.radio("ownership", "বাড়ির মালিকানা", [opt("own", "নিজের"), opt("others", "অন্যের"), opt("on_khas_land", "খাস জমির উপর"), opt("on_others_land", "অন্যের জমির উপর")], { span: 6 }),
  f.decimal("homesteadDecimal", "নিজের হলে বসতভিটার পরিমান শতাংশ কত?", { span: 6 }),
  f.int("houseCount", "বাড়িতে কয়টি ঘর আছে?", { span: 4 }),
  f.int("mainHouseRooms", "মূল ঘরের কক্ষ সংখ্যা কত?", { span: 4 }),
  f.text("otherHouses", "বাড়িতে অন্য কি ঘর আছে?", { span: 4 }),
  f.text("roofNote", "বাড়ি তৈরির উপাদান: ছাদ/চালা/ছাউনি", { span: 4 }),
  f.text("wallNote", "দেয়াল", { span: 4 }),
  f.text("floorNote", "মেঝে", { span: 4 }),
];

const assetFields: FieldDef[] = [
  ...[
    ["cow", "Cow"],
    ["goat", "Goat"],
    ["sheep", "Sheep"],
    ["duck", "Duck"],
    ["hen", "Hen"],
    ["otherLivestock", "Others"],
  ].map(([k, l]) => f.int(k, l, { span: 6 })),
  ...[
    ["bed", "Bed"],
    ["chair", "Chair"],
    ["tableCount", "Table"],
    ["cycle", "Cycle"],
    ["radio", "Radio"],
    ["ornament", "Ornament"],
    ["otherAsset", "Others"],
  ].map(([k, l]) => f.int(k, l, { span: 6 })),
  f.decimal("agriLandDecimal", "কৃষি জমির পরিমান শতাংশ", { span: 4 }),
  f.decimal("pondLandDecimal", "ঘের/পুকুর থাকলে জমির পরিমান শতাংশ", { span: 4 }),
  f.decimal("fallowLandDecimal", "পরিত্যাক্ত বা অনুর্বর বা অন্য কাজে ব্যবহৃত জমির পরিমান", { span: 4 }),
];

const otherFields: FieldDef[] = [
  f.radio(
    "waterSource",
    "খাবার পানির উৎস",
    ["tubewell:টিউবয়েল", "river:নদী", "canal:খাল", "pond:পুকুর", "filter:ফিল্টার", "psf:পিএসএফ", "rain:বৃষ্টির পানি", "supply:সাপ্লাই", "other:অন্যান্য"].map((x) => {
      const [v, l] = x.split(":");
      return opt(v, l);
    }),
    { span: 8 },
  ),
  f.radio("hasLatrine", "ল্যাট্রিন আছে?", [opt("true", "হ্যা"), opt("false", "না")], { span: 4 }),
];

/* ---------- small building blocks ---------- */

function Panel({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <div className="panel" style={{ marginBottom: 8 }}>
      <button
        type="button"
        className="panel-heading"
        aria-expanded={open}
        onClick={onToggle}
        style={{ display: "block", width: "100%", textAlign: "left", border: 0, cursor: "pointer", color: "var(--link)", fontSize: 13 }}
      >
        {open ? "−" : "+"} {title}
      </button>
      {open && <div className="panel-body">{children}</div>}
    </div>
  );
}

function CheckGroup({ label, options, value, onChange, disabled }: { label?: string; options: string[]; value: unknown; onChange: (v: string[]) => void; disabled?: boolean }) {
  const list = Array.isArray(value) ? (value as string[]) : [];
  return (
    <div style={{ marginBottom: 12 }}>
      {label && <div className="control-label">{label}</div>}
      {options.map((o) => (
        <label key={o} className="checkbox-inline">
          <input
            type="checkbox"
            disabled={disabled}
            checked={list.includes(o)}
            onChange={(e) => onChange(e.target.checked ? [...list, o] : list.filter((x) => x !== o))}
          />
          {o}
        </label>
      ))}
    </div>
  );
}

/** One upsert panel (house, land, asset, other): its own Save and Cancel. */
function UpsertPanel({
  memberId,
  part,
  initial,
  canWrite,
  onSaved,
  children,
}: {
  memberId: number;
  part: "house" | "land" | "asset" | "other" | `legacy/${LegacyPanel}`;
  initial: Row | null;
  canWrite: boolean;
  onSaved: (msg: Message) => void;
  children: (values: Row, set: (v: Row) => void) => ReactNode;
}) {
  const [values, setValues] = useState<Row>(initial ?? {});
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      const body = part === "other" ? { ...values, hasLatrine: values.hasLatrine === true || values.hasLatrine === "true" } : values;
      await api.put(`members/${memberId}/details/${part}`, body);
      onSaved({ kind: "success", text: "Saved successfully." });
    } catch (e) {
      onSaved({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      {children(values, setValues)}
      {canWrite && (
        <div className="form-actions">
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={save}>
            Save
          </button>
          <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => setValues(initial ?? {})}>
            Cancel
          </button>
        </div>
      )}
    </>
  );
}

function FamilyPanel({ memberId, rows, canWrite, onChanged }: { memberId: number; rows: Row[]; canWrite: boolean; onChanged: (msg: Message) => void }) {
  const [values, setValues] = useState<Row>({ gender: "female" });
  const [busy, setBusy] = useState(false);
  const editingId = values.id as number | undefined;

  const save = async () => {
    if (!values.name) {
      onChanged({ kind: "danger", text: "FamilyMemNames is required" });
      return;
    }
    setBusy(true);
    try {
      const body = { ...values };
      delete body.id;
      if (editingId) await api.put(`members/${memberId}/details/family-members/${editingId}`, body);
      else await api.post(`members/${memberId}/details/family-members`, body);
      setValues({});
      onChanged({ kind: "success", text: "Saved successfully." });
    } catch (e) {
      onChanged({ kind: "danger", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row: Row) => {
    if (!window.confirm(`Delete ${row.name}?`)) return;
    try {
      await api.del(`members/${memberId}/details/family-members/${row.id}`);
      onChanged({ kind: "success", text: "Deleted successfully." });
    } catch (e) {
      onChanged({ kind: "danger", text: errorMessage(e) });
    }
  };

  const columns: ColumnDef[] = [
    ...familyColumns,
    ...(canWrite
      ? [
          { key: "__edit", label: "Edit", render: (row: Row) => <button type="button" className="btn btn-link btn-xs" onClick={() => setValues(row)}>Edit</button> },
          { key: "__delete", label: "Delete", render: (row: Row) => <button type="button" className="btn btn-link btn-xs" onClick={() => remove(row)}>Delete</button> },
        ]
      : []),
  ];

  return (
    <>
      <FormSections sections={[{ columns: 3, fields: familyFields }]} values={values} onChange={setValues} disabled={!canWrite} />
      {canWrite && (
        <div className="form-actions">
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={save}>
            {editingId ? "Update" : "Save"}
          </button>
          {editingId && (
            <button type="button" className="btn btn-default btn-sm" onClick={() => setValues({})}>
              Cancel
            </button>
          )}
        </div>
      )}
      <div className="grid-wrap">
        <DataGrid columns={columns} rows={rows} />
      </div>
    </>
  );
}

/* ---------- page ---------- */

const PANELS = [
  "Family Information New (পরিবারে সদস্যদের তথ্য :)",
  "Home Information New (বাড়ি ও বসতভিটার অবস্থা :)",
  "Land Information New",
  "Asset Information New (জমি ও সম্পদের তথ্য :)",
  "Other Information New (অন্যান্য তথ্য :)",
];

/** The four old panels: a few headline figures and a note each (the reference keeps them collapsed and unused). */
const LEGACY: [LegacyPanel, string, FieldDef[]][] = [
  ["family", "Family Information", [f.int("totalMembers", "Total Family Members"), f.int("earningMembers", "Earning Members"), f.int("schoolGoing", "School-going Children"), f.area("notes", "Notes")]],
  ["home", "Home Information", [f.text("homeType", "Home Type"), f.int("rooms", "Rooms"), f.area("notes", "Notes")]],
  ["land", "Land Information", [f.decimal("totalLandDecimal", "Total Land (decimal)"), f.decimal("cultivableDecimal", "Cultivable Land (decimal)"), f.area("notes", "Notes")]],
  ["asset", "Asset Information", [f.money("totalAssetValue", "Total Asset Value"), f.area("notes", "Notes")]],
];

const pickerFields: FieldDef[] = [f.select("centerId", "Samity Name", "centers"), f.ac("memberId", "Member", "members/search", { dependsOn: "centerId" })];

export function MemberDetailsPage() {
  const canWrite = useCanWrite("/members/details");
  const [picker, setPicker] = useState<Row>({});
  const [open, setOpen] = useState<number | null>(0);
  const [reload, setReload] = useState(0);
  const [message, setMessage] = useState<Message>(null);
  const memberId = picker.memberId as number | undefined;
  const { data, error, loading } = useData<Details>(memberId ? `members/${memberId}/details` : null, undefined, reload);

  const changed = (msg: Message) => {
    setMessage(msg);
    if (msg?.kind === "success") setReload((r) => r + 1);
  };

  return (
    <PageFrame title="Member Details" crumbs={["MemberDetail", "Create"]}>
      <div className="form-grid">
        {pickerFields.map((field) => (
          <div key={field.key} className="form-group" style={{ gridColumn: "span 4" }}>
            <label>{field.label}</label>
            <FieldInput
              field={field}
              values={picker}
              onChange={(v) => {
                setMessage(null);
                setPicker((p) => (field.key === "centerId" ? { centerId: v } : setPath(p, field.key, v)));
              }}
            />
          </div>
        ))}
      </div>
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      {error && <Alert kind="danger">{error.message}</Alert>}
      {!memberId && <p className="text-muted">Select a samity and a member to see or enter the member&apos;s details.</p>}
      {memberId && loading && !data && <p className="spinner-note">Loading…</p>}
      {memberId && data && (
        <div key={`${memberId}-${reload}`}>
          {PANELS.map((title, i) => (
            <Panel key={title} title={title} open={open === i} onToggle={() => setOpen(open === i ? null : i)}>
              {i === 0 && <FamilyPanel memberId={memberId} rows={data.familyMembers ?? []} canWrite={canWrite} onChanged={changed} />}
              {i === 1 && (
                <UpsertPanel memberId={memberId} part="house" initial={data.house} canWrite={canWrite} onSaved={changed}>
                  {(v, set) => (
                    <>
                      <CheckGroup label="Wall" options={WALLS} value={v.wallMaterials} disabled={!canWrite} onChange={(x) => set({ ...v, wallMaterials: x })} />
                      <CheckGroup label="Roof" options={ROOFS} value={v.roofMaterials} disabled={!canWrite} onChange={(x) => set({ ...v, roofMaterials: x })} />
                      <FormSections sections={[{ fields: houseFields }]} values={v} onChange={set} disabled={!canWrite} />
                    </>
                  )}
                </UpsertPanel>
              )}
              {i === 2 && (
                <UpsertPanel memberId={memberId} part="land" initial={data.land} canWrite={canWrite} onSaved={changed}>
                  {(v, set) => (
                    <>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, max-content)", gap: "6px 40px", marginBottom: 12 }}>
                        {LAND_TYPES.map(([key, label]) => {
                          const list = Array.isArray(v.landTypes) ? (v.landTypes as string[]) : [];
                          return (
                            <label key={key} className="checkbox-inline">
                              <input
                                type="checkbox"
                                disabled={!canWrite}
                                checked={list.includes(key)}
                                onChange={(e) => set({ ...v, landTypes: e.target.checked ? [...list, key] : list.filter((x) => x !== key) })}
                              />
                              {label}
                            </label>
                          );
                        })}
                      </div>
                      <FormSections sections={[{ columns: 2, fields: [f.text("borgaCondition", "Borga Condition")] }]} values={v} onChange={set} disabled={!canWrite} />
                    </>
                  )}
                </UpsertPanel>
              )}
              {i === 3 && (
                <UpsertPanel memberId={memberId} part="asset" initial={data.asset} canWrite={canWrite} onSaved={changed}>
                  {(v, set) => <FormSections sections={[{ fields: assetFields }]} values={v} onChange={set} disabled={!canWrite} />}
                </UpsertPanel>
              )}
              {i === 4 && (
                <UpsertPanel
                  memberId={memberId}
                  part="other"
                  initial={data.other ? { ...data.other, hasLatrine: data.other.hasLatrine === null || data.other.hasLatrine === undefined ? null : String(data.other.hasLatrine) } : null}
                  canWrite={canWrite}
                  onSaved={changed}
                >
                  {(v, set) => <FormSections sections={[{ fields: otherFields }]} values={v} onChange={set} disabled={!canWrite} />}
                </UpsertPanel>
              )}
            </Panel>
          ))}
          {LEGACY.map(([panel, title, fields], j) => {
            const index = PANELS.length + j;
            return (
              <Panel key={panel} title={title} open={open === index} onToggle={() => setOpen(open === index ? null : index)}>
                <UpsertPanel memberId={memberId} part={`legacy/${panel}`} initial={data.legacy?.[panel] ?? null} canWrite={canWrite} onSaved={changed}>
                  {(v, set) => <FormSections sections={[{ columns: 2, fields }]} values={v} onChange={set} disabled={!canWrite} />}
                </UpsertPanel>
              </Panel>
            );
          })}
        </div>
      )}
    </PageFrame>
  );
}

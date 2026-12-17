"use client";

import { useState, type FormEvent } from "react";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useCanWrite, useSession } from "@/lib/auth";
import { useOptions, type Option } from "@/lib/options";
import { useData } from "@/lib/useApi";

type Notice = { kind: "success" | "danger"; text: string } | null;

function OptionList({ options, empty }: { options: Option[]; empty: string }) {
  return (
    <>
      <option value="">{empty}</option>
      {options.map((o) => (
        <option key={String(o.value)} value={String(o.value)}>
          {o.label}
        </option>
      ))}
    </>
  );
}

interface MappedOffice {
  id: number;
  code: string;
  name: string;
  assigned: boolean;
}

/** Employee Office Mapping: choose head / zone / area, type the employee code, tick branches, Create. */
export function EmployeeOfficeMapPage() {
  const canWrite = useCanWrite("/security/employee-office-map");
  const [headId, setHeadId] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [areaId, setAreaId] = useState("");
  const [employeeCode, setEmployeeCode] = useState("");
  const [lookup, setLookup] = useState<{ employeeCode: string; areaId: string } | null>(null);
  const [ticks, setTicks] = useState<Record<number, boolean>>({});
  const [notice, setNotice] = useState<Notice>(null);
  const [saving, setSaving] = useState(false);
  const heads = useOptions("offices?level=1");
  const zones = useOptions("offices", "headOfficeId", headId);
  const areas = useOptions("offices", "zoneId", zoneId);
  const { data, loading, error } = useData<{ employee?: { name?: string }; offices: MappedOffice[] }>(
    lookup ? "security/employee-office-map" : null,
    lookup ?? undefined,
  );
  const offices = data?.offices ?? [];
  const isOn = (o: MappedOffice) => ticks[o.id] ?? o.assigned;

  const save = async () => {
    setSaving(true);
    setNotice(null);
    try {
      await api.put("security/employee-office-map", { employeeCode, officeIds: offices.filter(isOn).map((o) => o.id) });
      setNotice({ kind: "success", text: "Office mapping saved." });
    } catch (e) {
      setNotice({ kind: "danger", text: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  const show = () => {
    setTicks({});
    setLookup({ employeeCode, areaId });
  };

  return (
    <PageFrame title="Employee Office Mapping" crumbs={["EmployeeOfficeMapping", "Index"]}>
      {error && <Alert kind="danger">{error.message}</Alert>}
      {notice && <Alert kind={notice.kind}>{notice.text}</Alert>}
      <div className="form-grid cols-2">
        <div className="form-group">
          <label htmlFor="eom-head">Head Office</label>
          <select id="eom-head" className="form-control" value={headId} onChange={(e) => (setHeadId(e.target.value), setZoneId(""), setAreaId(""))}>
            <OptionList options={heads.options} empty="Please Select" />
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="eom-code">Employee Code</label>
          <input id="eom-code" className="form-control" value={employeeCode} onChange={(e) => setEmployeeCode(e.target.value)} onBlur={() => employeeCode && areaId && show()} />
        </div>
        <div className="form-group">
          <label htmlFor="eom-zone">Zone Office</label>
          <select id="eom-zone" className="form-control" value={zoneId} onChange={(e) => (setZoneId(e.target.value), setAreaId(""))}>
            <OptionList options={zones.options} empty="Please Select" />
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="eom-area">Area Office</label>
          <select
            id="eom-area"
            className="form-control"
            value={areaId}
            onChange={(e) => {
              setAreaId(e.target.value);
              if (employeeCode && e.target.value) {
                setTicks({});
                setLookup({ employeeCode, areaId: e.target.value });
              }
            }}
          >
            <OptionList options={areas.options} empty="Please Select" />
          </select>
        </div>
      </div>
      {data?.employee?.name && (
        <p>
          Employee: <strong>{data.employee.name}</strong>
        </p>
      )}
      <h4 className="section-title">Assigned Office List:</h4>
      {loading && <p className="spinner-note">Loading…</p>}
      {!lookup && <p className="help-block">Type the employee code and choose an Area Office to see its branches.</p>}
      <ul className="check-list">
        {offices.map((o) => (
          <li key={o.id}>
            <label>
              <input type="checkbox" checked={isOn(o)} disabled={!canWrite} onChange={(e) => setTicks((t) => ({ ...t, [o.id]: e.target.checked }))} /> {o.code} - {o.name}
            </label>
          </li>
        ))}
      </ul>
      {canWrite && (
        <div className="form-actions">
          <button type="button" className="btn btn-primary" disabled={saving || !lookup || offices.length === 0} onClick={save}>
            {saving ? "Saving…" : "Create"}
          </button>
        </div>
      )}
    </PageFrame>
  );
}

/** Change Password for the signed-in user. */
export function ChangePasswordPage() {
  const { me } = useSession();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<Notice>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const problems: Record<string, string> = {};
    if (!form.currentPassword) problems.currentPassword = "Current password is required.";
    if (!form.newPassword) problems.newPassword = "New password is required.";
    if (form.newPassword !== form.confirmPassword) problems.confirmPassword = "The new password and confirmation password do not match.";
    setErrors(problems);
    setNotice(null);
    if (Object.keys(problems).length) return;
    setSaving(true);
    try {
      await api.post("auth/change-password", form);
      setNotice({ kind: "success", text: "Your password has been changed." });
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors());
      setNotice({ kind: "danger", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const field = (key: keyof typeof form, label: string, autoComplete: string) => (
    <div className={errors[key] ? "form-group has-error" : "form-group"}>
      <label htmlFor={`cp-${key}`}>{label}</label>
      <input
        id={`cp-${key}`}
        type="password"
        className="form-control"
        autoComplete={autoComplete}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
      {errors[key] && <span className="help-block">{errors[key]}</span>}
    </div>
  );

  return (
    <PageFrame title="Change Password" crumbs={["Manage", "ChangePassword"]}>
      <p>
        You&apos;re logged in as <strong>{me?.user.username}</strong>.
      </p>
      {notice && <Alert kind={notice.kind}>{notice.text}</Alert>}
      <form onSubmit={submit} noValidate className="narrow-form">
        {field("currentPassword", "Current password", "current-password")}
        {field("newPassword", "New password", "new-password")}
        {field("confirmPassword", "Confirm new password", "new-password")}
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Change password"}
          </button>
        </div>
      </form>
    </PageFrame>
  );
}

/** SMS Configuration: the gateway account. The auth token is write-only and never shown again. */
export function SmsConfigPage() {
  const canWrite = useCanWrite("/security/sms-config");
  const { data, loading } = useData<{ accountSid?: string; phoneNo?: string }>("sms/config");
  const [edit, setEdit] = useState<{ accountSid: string; authToken: string; phoneNo: string } | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [saving, setSaving] = useState(false);
  const form = edit ?? { accountSid: data?.accountSid ?? "", authToken: "", phoneNo: data?.phoneNo ?? "" };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const body = form.authToken ? form : { accountSid: form.accountSid, phoneNo: form.phoneNo };
      await api.put("sms/config", body);
      setNotice({ kind: "success", text: "SMS configuration saved." });
      setEdit({ ...form, authToken: "" });
    } catch (err) {
      setNotice({ kind: "danger", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageFrame title="SMS Configuration" crumbs={["SmsConfig", "Create"]}>
      {notice && <Alert kind={notice.kind}>{notice.text}</Alert>}
      {loading && <p className="spinner-note">Loading…</p>}
      <form onSubmit={submit} noValidate className="narrow-form">
        <div className="form-group">
          <label htmlFor="sc-sid">Account SID</label>
          <input id="sc-sid" className="form-control" disabled={!canWrite} value={form.accountSid} onChange={(e) => setEdit({ ...form, accountSid: e.target.value })} />
        </div>
        <div className="form-group">
          <label htmlFor="sc-token">Auth Token</label>
          <input
            id="sc-token"
            type="password"
            autoComplete="off"
            className="form-control"
            placeholder={data?.accountSid ? "Leave blank to keep the saved token" : ""}
            disabled={!canWrite}
            value={form.authToken}
            onChange={(e) => setEdit({ ...form, authToken: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label htmlFor="sc-phone">Phone No</label>
          <input id="sc-phone" className="form-control" disabled={!canWrite} value={form.phoneNo} onChange={(e) => setEdit({ ...form, phoneNo: e.target.value })} />
        </div>
        {canWrite && (
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : "Create"}
            </button>
          </div>
        )}
      </form>
    </PageFrame>
  );
}

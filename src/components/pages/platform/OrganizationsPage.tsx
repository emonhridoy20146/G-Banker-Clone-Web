"use client";

import { useState, type FormEvent } from "react";
import { ApiTable } from "@/components/crud/ApiTable";
import { FormSections, toBody, validate } from "@/components/crud/FormSections";
import { Modal } from "@/components/ui/Modal";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { c, f } from "@/config/helpers";
import type { ColumnDef, FieldDef } from "@/config/types";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useSession } from "@/lib/auth";
import type { Row } from "@/lib/util";

type Notice = { kind: "success" | "danger"; text: string } | null;
type Dialog = { mode: "create" } | { mode: "edit"; row: Row } | { mode: "password"; row: Row } | null;

/** The API asks for at least 8 characters. */
const MIN_PASSWORD = 8;

const orgFields: FieldDef[] = [
  f.text("code", "Organization Code", { required: true, lockedOnEdit: true, help: "Short code typed at login, e.g. NGO2" }),
  f.text("name", "Organization Name", { required: true }),
  f.text("nameBn", "Name (Bangla)"),
  f.text("appTitle", "Application Title"),
  f.area("address", "Address", { span: 12 }),
];

const setupFields: FieldDef[] = [
  f.text("headOfficeCode", "Head Office Code", { placeholder: "100000" }),
  f.text("headOfficeName", "Head Office Name", { placeholder: "Same as the organization name" }),
  f.text("adminUsername", "Admin User Name", { required: true }),
  f.text("adminFullName", "Admin Full Name"),
  { key: "adminPassword", label: "Admin Password", type: "password", required: true, help: `At least ${MIN_PASSWORD} characters` },
];

const editFields: FieldDef[] = [...orgFields.slice(1), f.bool("isActive", "Active (users can sign in)")];
const passwordFields: FieldDef[] = [
  f.text("username", "Admin User Name", { help: "Leave blank for the organization's first Super Admin" }),
  { key: "password", label: "New Password", type: "password", required: true, help: `At least ${MIN_PASSWORD} characters` },
];

const passwordProblem = (v: Row, key: string) => (String(v[key] ?? "").length < MIN_PASSWORD ? { [key]: `At least ${MIN_PASSWORD} characters` } : {});

/** Platform owner's screen: every NGO on this installation, create a new one, deactivate, reset its admin password. */
export function OrganizationsPage() {
  const { me } = useSession();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [values, setValues] = useState<Row>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  if (!me.user.isPlatformAdmin) {
    return (
      <PageFrame title="Organizations">
        <Alert kind="warning">Only the platform administrator can manage organizations.</Alert>
      </PageFrame>
    );
  }

  const open = (next: Dialog) => {
    setErrors({});
    setNotice(null);
    setValues(next?.mode === "edit" ? { ...next.row } : {});
    setDialog(next);
  };

  const fields = dialog?.mode === "create" ? [...orgFields, ...setupFields] : dialog?.mode === "edit" ? editFields : passwordFields;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!dialog) return;
    const problems = {
      ...validate(fields, values, dialog.mode === "edit"),
      ...(dialog.mode === "create" ? passwordProblem(values, "adminPassword") : {}),
      ...(dialog.mode === "password" ? passwordProblem(values, "password") : {}),
    };
    setErrors(problems);
    if (Object.keys(problems).length) return;
    setBusy(true);
    try {
      // Head office fields and the reset user name are optional strings: leave them out rather than send null.
      const body = Object.fromEntries(Object.entries(toBody(fields, values, dialog.mode === "edit")).filter(([, v]) => v !== null));
      if (dialog.mode === "create") await api.post("platform/organizations", { ...body, code: String(body.code).trim().toUpperCase() });
      if (dialog.mode === "edit") await api.put(`platform/organizations/${dialog.row.id}`, body);
      if (dialog.mode === "password") await api.post(`platform/organizations/${dialog.row.id}/reset-admin-password`, body);
      setNotice({
        kind: "success",
        text:
          dialog.mode === "create"
            ? `Organization ${String(body.code).toUpperCase()} created. Its admin signs in with that organization code.`
            : dialog.mode === "edit"
              ? "Organization saved."
              : "Admin password changed.",
      });
      setDialog(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors());
      setNotice({ kind: "danger", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const columns: ColumnDef[] = [
    c("code", "Code"),
    c("name", "Organization"),
    c("appTitle", "App Title"),
    c("userCount", "Users"),
    c("isActive", "Active", "bool"),
    c("createdAt", "Created", "date"),
    {
      key: "__actions",
      label: "Actions",
      render: (row: Row) => (
        <span style={{ display: "inline-flex", gap: 6 }}>
          <button type="button" className="btn btn-default btn-xs" onClick={() => open({ mode: "edit", row })}>
            Edit
          </button>
          <button type="button" className="btn btn-warning btn-xs" onClick={() => open({ mode: "password", row })}>
            Reset Admin Password
          </button>
        </span>
      ),
    },
  ];

  const title = dialog?.mode === "create" ? "New Organization" : dialog?.mode === "edit" ? `Edit ${String(dialog.row.code)}` : `Reset Admin Password · ${String(dialog?.row.code ?? "")}`;

  return (
    <PageFrame
      title="Organizations"
      crumbs={["Platform", "Organizations"]}
      actions={
        <button type="button" className="btn btn-info btn-sm" onClick={() => open({ mode: "create" })}>
          New Organization
        </button>
      }
    >
      {notice && !dialog && <Alert kind={notice.kind}>{notice.text}</Alert>}
      <p className="help-block">
        Every organization (NGO) has its own offices, members, accounts and users. A new organization gets roles, page permissions, a chart of accounts,
        settings, a head office tree and one admin user.
      </p>
      <ApiTable path="platform/organizations" columns={columns} search={{ placeholder: "Code or name" }} reloadKey={reloadKey} />
      {dialog && (
        <Modal
          title={title}
          wide={dialog.mode === "create"}
          onClose={() => setDialog(null)}
          footer={
            <button type="submit" form="org-form" className="btn btn-primary btn-sm" disabled={busy}>
              {busy ? "Saving…" : dialog.mode === "create" ? "Create" : "Save"}
            </button>
          }
        >
          {notice?.kind === "danger" && <Alert kind="danger">{notice.text}</Alert>}
          <form id="org-form" onSubmit={submit} noValidate>
            <FormSections
              sections={
                dialog.mode === "create"
                  ? [
                      { title: "Organization", columns: 2, fields: orgFields },
                      { title: "Head office and first admin", columns: 2, fields: setupFields },
                    ]
                  : [{ columns: 1, fields }]
              }
              values={values}
              errors={errors}
              editing={dialog.mode === "edit"}
              onChange={setValues}
            />
          </form>
        </Modal>
      )}
    </PageFrame>
  );
}

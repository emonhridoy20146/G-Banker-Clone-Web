"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import type { CrudPage } from "@/config/types";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useCanWrite, useSession } from "@/lib/auth";
import { useData } from "@/lib/useApi";
import type { Row } from "@/lib/util";
import { allFields, defaultValues, FormSections, recordValues, toBody, validate } from "./FormSections";

interface Props {
  page: CrudPage;
  /** Record id when editing. */
  id?: string;
}

export function CrudFormPage({ page, id }: Props) {
  const form = page.form!;
  const router = useRouter();
  const { me } = useSession();
  const canWrite = useCanWrite(page.route);
  const editing = id !== undefined;
  const resource = page.api.split("?")[0];
  const fields = useMemo(() => allFields(form.sections), [form.sections]);

  const { data: record, error: loadError, loading } = useData<Row>(editing ? `${resource}/${id}` : null);
  const [edited, setEdited] = useState<Row | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const initial = useMemo(
    () => (editing ? (record ? recordValues(fields, record) : null) : defaultValues(fields, me)),
    [editing, record, fields, me],
  );
  const values = edited ?? initial;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!values) return;
    const problems = validate(fields, values, editing);
    setErrors(problems);
    setFailure(null);
    if (Object.keys(problems).length) return;
    setSaving(true);
    try {
      let body = toBody(fields, values, editing);
      if (form.toBody) body = form.toBody(body);
      if (editing) await api.put(`${resource}/${id}`, body);
      else await api.post(resource, body);
      router.push(page.route);
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors());
      setFailure(errorMessage(err));
      setSaving(false);
    }
  };

  const title = editing ? (form.editTitle ?? form.title.replace(/Create|Add/, "Edit")) : form.title;

  return (
    <PageFrame
      title={title}
      crumbs={page.crumbs ? [...page.crumbs.slice(0, -1), editing ? "Edit" : "Create"] : undefined}
      actions={<Link href={page.route}>Back to List</Link>}
    >
      {loadError && <Alert kind="danger">{loadError.message}</Alert>}
      {failure && <Alert kind="danger">{failure}</Alert>}
      {loading && <p className="spinner-note">Loading…</p>}
      {values && (
        <form onSubmit={submit} noValidate>
          <FormSections
            sections={form.sections}
            columns={form.columns}
            layout={form.layout}
            values={values}
            record={record}
            errors={errors}
            editing={editing}
            disabled={!canWrite}
            onChange={setEdited}
          />
          {canWrite && (
            <div className="form-actions">
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                {saving ? "Saving…" : (form.saveLabel ?? "Save")}
              </button>
            </div>
          )}
        </form>
      )}
    </PageFrame>
  );
}

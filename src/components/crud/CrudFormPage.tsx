"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState, type FormEvent } from "react";
import type { CrudPage } from "@/config/types";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useCanWrite, useSession } from "@/lib/auth";
import { useData } from "@/lib/useApi";
import { getPath, type Row } from "@/lib/util";
import { allFields, defaultValues, FormSections, recordValues, toBody, validate } from "./FormSections";
import { useFormEffects } from "./useFormEffects";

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
  const [saved, setSaved] = useState<string | null>(null);

  const initial = useMemo(
    () => (editing ? (record ? { ...recordValues(fields, record), ...pickKeys(record, form.extraKeys) } : null) : defaultValues(fields, me)),
    [editing, record, fields, me, form.extraKeys],
  );
  const values = edited ?? initial;
  const update = useCallback((patch: (v: Row) => Row) => setEdited((cur) => patch(cur ?? initial ?? {})), [initial]);
  useFormEffects(form.effects, values, update);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!values) return;
    const problems = validate(fields, values, editing);
    setErrors(problems);
    setFailure(null);
    setSaved(null);
    if (Object.keys(problems).length) return;
    const extraProblem = form.check?.(values);
    if (extraProblem) {
      setFailure(extraProblem);
      return;
    }
    setSaving(true);
    try {
      let body = toBody(fields, values, editing);
      body = { ...body, ...pickKeys(values, form.extraKeys) };
      if (form.toBody) body = form.toBody(body);
      const saved = editing
        ? await (form.updateMethod === "PATCH" ? api.patch<Row> : api.put<Row>)(`${resource}/${id}`, body) : await api.post<Row>(resource, body);
      const savedId = (saved?.id as number | undefined) ?? id;
      for (const field of fields) {
        const file = getPath(values, field.key);
        if (field.type === "image" && field.uploadPath && file instanceof File && savedId !== undefined) {
          const data = new FormData();
          data.append("file", file);
          await api.upload(`${resource}/${savedId}/${field.uploadPath}`, data, "PUT");
        }
      }
      if (page.formOnly) {
        setSaved("Saved successfully.");
        setEdited(null);
        setSaving(false);
      } else router.push(page.route);
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors());
      setFailure(errorMessage(err));
      setSaving(false);
    }
  };

  const title = editing ? (form.editTitle ?? form.title.replace(/Create|Add/, "Edit")) : form.title;
  const Extra = form.extra;
  const Aside = form.aside;
  const extraProps = values ? { values, onChange: (v: Row) => setEdited(v), disabled: !canWrite, record, editing } : null;

  return (
    <PageFrame
      title={title}
      crumbs={page.crumbs ? (page.formOnly ? page.crumbs : [...page.crumbs.slice(0, -1), editing ? "Edit" : "Create"]) : undefined}
      actions={page.formOnly ? undefined : <Link href={page.route}>Back to List</Link>}
    >
      {loadError && <Alert kind="danger">{loadError.message}</Alert>}
      {failure && <Alert kind="danger">{failure}</Alert>}
      {saved && <Alert kind="success">{saved}</Alert>}
      {loading && <p className="spinner-note">Loading…</p>}
      {values && extraProps && (
        <form onSubmit={submit} noValidate>
          <div style={Aside ? { display: "grid", gridTemplateColumns: "minmax(0, 1fr) 300px", gap: 28 } : undefined}>
            <div>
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
            </div>
            {Aside && <Aside {...extraProps} />}
          </div>
          {Extra && <Extra {...extraProps} />}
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

function pickKeys(source: Row, keys: string[] | undefined): Row {
  const out: Row = {};
  for (const k of keys ?? []) if (source[k] !== undefined) out[k] = source[k];
  return out;
}

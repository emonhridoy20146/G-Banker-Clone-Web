"use client";

import { useMemo, useState } from "react";
import type { ProcessPage as ProcessDef } from "@/config/types";
import { defaultValues, FormSections, toBody, validate } from "@/components/crud/FormSections";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite, useSession } from "@/lib/auth";
import type { Row } from "@/lib/util";

interface ProcessResult {
  status: string;
  message: string;
  details?: Row;
}

/** Tables found in a result's `details` (LLP preview lines, generated vouchers …). */
function DetailsView({ details }: { details: Row }) {
  const scalars = Object.entries(details).filter(([, v]) => v === null || typeof v !== "object");
  const tables = Object.entries(details).filter(([, v]) => Array.isArray(v) && v.length > 0 && typeof v[0] === "object");
  return (
    <>
      {scalars.length > 0 && (
        <table className="table" style={{ maxWidth: 520 }}>
          <tbody>
            {scalars.map(([k, v]) => (
              <tr key={k}>
                <th>{k}</th>
                <td>{String(v ?? "")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {tables.map(([name, rows]) => {
        const list = rows as Row[];
        const keys = Object.keys(list[0]);
        return (
          <div className="grid-scroll" key={name} style={{ marginTop: 12 }}>
            <table className="grid">
              <thead>
                <tr>
                  {keys.map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((row, i) => (
                  <tr key={i}>
                    {keys.map((k) => (
                      <td key={k}>{String(row[k] ?? "")}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </>
  );
}

/** A period-processing page: optional inputs, a `Process` button and the result message. */
export function ProcessPage({ page }: { page: ProcessDef }) {
  const { me, refresh } = useSession();
  const canWrite = useCanWrite(page.route);
  const sections = useMemo(() => [{ columns: 1 as const, fields: (page.fields ?? []).map((x) => ({ span: 5, ...x })) }], [page.fields]);
  const fields = sections[0].fields;
  const [edited, setEdited] = useState<Row | null>(null);
  const values = edited ?? defaultValues(fields, me);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const run = async (preview: boolean) => {
    const problems = validate(fields, values, false);
    setErrors(problems);
    if (Object.keys(problems).length) return;
    if (!preview && page.confirm && !window.confirm(page.confirm)) return;
    setBusy(true);
    setResult(null);
    setFailure(null);
    try {
      const body = toBody(fields, values, false);
      const res = await api.post<ProcessResult>(`process/${page.slug}`, preview ? { ...body, preview: true } : body);
      setResult(res ?? { status: "success", message: "Process completed successfully" });
      if (!preview) refresh();
    } catch (e) {
      setFailure(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageFrame title={page.title} crumbs={["Process", page.title]}>
      {failure && <Alert kind="danger">{failure}</Alert>}
      {result && <Alert kind="success">{result.message}</Alert>}
      {fields.length > 0 && <FormSections sections={sections} values={values} errors={errors} onChange={setEdited} />}
      {canWrite && (
        <div className="form-actions">
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => run(false)}>
            {busy ? "Processing…" : "Process"}
          </button>
          {page.preview && (
            <button type="button" className="btn btn-default btn-sm" disabled={busy} onClick={() => run(true)}>
              Preview
            </button>
          )}
        </div>
      )}
      {result?.details && <DetailsView details={result.details} />}
    </PageFrame>
  );
}

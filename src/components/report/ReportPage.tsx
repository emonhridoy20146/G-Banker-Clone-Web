"use client";

import { useMemo, useState } from "react";
import catalog from "../../../docs/api-contract/catalog/reports.json";
import type { FieldDef } from "@/config/types";
import { defaultValues, FormSections, validate } from "@/components/crud/FormSections";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useSession } from "@/lib/auth";
import { useData } from "@/lib/useApi";
import { getPath, type Row } from "@/lib/util";
import { ReportViewer, type ReportResult } from "./ReportViewer";

interface ReportParam {
  key: string;
  label: string;
  type: "select" | "autocomplete" | "date" | "year" | "month" | "checkbox" | "radio" | "number" | "readonly";
  source?: string;
  dependsOn?: string;
  options?: (string | number)[];
  required?: boolean;
  default?: unknown;
}

interface ReportDef {
  slug: string;
  name: string;
  groups?: { group: string; label: string }[];
  params: ReportParam[];
  buttons: string[];
  implemented?: boolean;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Autocomplete sources of the report catalog are resource names; the search endpoints live one level down. */
const AC_SOURCES: Record<string, string> = { members: "members/search", "acc-charts": "acc-charts/search" };

/** Report parameter → form field (the same inputs the entry forms use). */
function toField(p: ReportParam, year: number): FieldDef {
  const base = { key: p.key, label: p.label, required: p.required, default: p.default, dependsOn: p.dependsOn };
  switch (p.type) {
    case "select":
      return { ...base, type: "select", source: p.source, options: p.options, emptyLabel: p.required ? "Please Select" : "SELECT ALL" };
    case "readonly":
      return { ...base, type: "select", source: p.source, options: p.options, readOnly: true, emptyLabel: "" };
    case "autocomplete":
      return { ...base, type: "autocomplete", source: AC_SOURCES[p.source ?? ""] ?? p.source };
    case "date":
      return { ...base, type: "date" };
    case "year":
      return { ...base, type: "int", default: p.default ?? year };
    case "month":
      return { ...base, type: "select", options: MONTHS.map((label, i) => ({ value: i + 1, label })) };
    case "checkbox":
      return { ...base, type: "bool", default: p.default ?? false };
    case "radio":
      return { ...base, type: "radio", options: p.options, default: p.default ?? p.options?.[0] };
    default:
      return { ...base, type: "int" };
  }
}

function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

interface Props {
  slug: string;
  /** Breadcrumb group ("Daily", "Account Reports"). */
  group?: string;
}

/** Report page: parameter form built from the report definition, `View` (and `Export`) buttons, printable result. */
export function ReportPage({ slug, group }: Props) {
  const { me } = useSession();
  // The API's list says which reports are built; the bundled catalog is the fallback for the form itself.
  const { data: served, loading } = useData<ReportDef[]>("reports");
  const def = useMemo<ReportDef | undefined>(
    () => served?.find((r) => r.slug === slug) ?? (catalog as ReportDef[]).find((r) => r.slug === slug),
    [served, slug],
  );

  const year = Number((me.businessDay.transactionDate ?? "").slice(0, 4)) || new Date().getFullYear();
  const fields = useMemo(() => (def?.params ?? []).map((p) => toField(p, year)), [def, year]);
  const sections = useMemo(() => [{ fields }], [fields]);
  const [edited, setEdited] = useState<Row | null>(null);
  const values = edited ?? defaultValues(fields, me);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [report, setReport] = useState<ReportResult | null>(null);

  if (!def) {
    return (
      <PageFrame title="Report" crumbs={["Reports"]}>
        {loading ? <p className="spinner-note">Loading…</p> : <Alert kind="warning">This report does not exist.</Alert>}
      </PageFrame>
    );
  }

  const run = async (button: string) => {
    const problems = validate(fields, values, false);
    setErrors(problems);
    if (Object.keys(problems).length) return;
    const params: Row = {};
    for (const field of fields) {
      const v = getPath(values, field.key);
      if (v !== undefined && v !== null && v !== "") params[field.key] = v;
    }
    const format = button === "Export" ? "xlsx" : button === "PDF" ? "pdf" : "json";
    const variant = ["View", "Export", "PDF"].includes(button) ? undefined : button;
    setBusy(true);
    setFailure(null);
    try {
      if (format === "json") {
        setReport(await api.post<ReportResult>(`reports/${slug}/run`, { params, format, variant }));
      } else {
        saveBlob(await api.download(`reports/${slug}/run`, { params, format, variant }), `${slug}.${format}`);
      }
    } catch (e) {
      setReport(null);
      setFailure(e instanceof ApiError && e.status === 501 ? "This report is not available yet" : errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageFrame title={def.name} crumbs={[group ?? def.groups?.[0]?.label ?? "Reports", def.name]}>
      {failure && <Alert kind={failure === "This report is not available yet" ? "info" : "danger"}>{failure}</Alert>}
      <div className="no-print">
        <FormSections sections={sections} columns={3} values={values} errors={errors} onChange={setEdited} />
        <div className="form-actions">
          {def.buttons.map((button) => (
            <button
              key={button}
              type="button"
              className={button === "Export" ? "btn btn-default btn-sm" : "btn btn-primary btn-sm"}
              disabled={busy}
              onClick={() => run(button)}
            >
              {button}
            </button>
          ))}
        </div>
      </div>
      {report && (
        <>
          <div className="report-toolbar no-print">
            <button type="button" className="btn btn-default btn-sm" onClick={() => window.print()}>
              Print
            </button>
            <button type="button" className="btn btn-default btn-sm" disabled={busy} onClick={() => run("PDF")}>
              Download PDF
            </button>
          </div>
          <ReportViewer report={report} />
        </>
      )}
    </PageFrame>
  );
}

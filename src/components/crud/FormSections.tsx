"use client";

import type { FieldDef, FormSection } from "@/config/types";
import { applyChange, FormField } from "@/components/ui/Field";
import type { Me } from "@/lib/auth";
import { getPath, isBlank, setPath, type Row } from "@/lib/util";

export function allFields(sections: FormSection[]): FieldDef[] {
  return sections.flatMap((s) => s.fields);
}

/** Initial values of a create form: field defaults, with session placeholders resolved. */
export function defaultValues(fields: FieldDef[], me: Me): Row {
  let values: Row = {};
  for (const f of fields) {
    let v = f.default;
    if (v === "businessDate") v = me.businessDay.transactionDate;
    else if (v === "currentOffice") v = me.office.id;
    if (v !== undefined) values = setPath(values, f.key, v);
  }
  return values;
}

/** Values of an edit form: the record's own value for every field key. */
export function recordValues(fields: FieldDef[], record: Row): Row {
  let values: Row = {};
  for (const f of fields) {
    const v = getPath(record, f.key);
    if (v !== undefined) values = setPath(values, f.key, v);
  }
  return values;
}

export function isVisible(field: FieldDef, values: Row, editing: boolean): boolean {
  if (field.editOnly && !editing) return false;
  return field.visibleWhen ? field.visibleWhen(values) : true;
}

/** Required-field check; returns errors keyed by field key. */
export function validate(fields: FieldDef[], values: Row, editing: boolean): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    if (!f.required || f.readOnly || !isVisible(f, values, editing)) continue;
    if (f.enabledWhen && !f.enabledWhen(values)) continue;
    if (isBlank(getPath(values, f.key))) errors[f.key] = `${f.label} is required`;
  }
  return errors;
}

/** Request body: every visible, writable, non-transient field; blanks become `null`. */
export function toBody(fields: FieldDef[], values: Row, editing: boolean): Row {
  let body: Row = {};
  for (const f of fields) {
    if (f.transient || f.readOnly || f.compute || f.type === "image" || !isVisible(f, values, editing)) continue;
    const v = getPath(values, f.key);
    body = setPath(body, f.key, v === undefined || v === "" ? null : v);
  }
  return body;
}

interface Props {
  sections: FormSection[];
  columns?: 1 | 2 | 3 | 4;
  layout?: "stacked" | "horizontal";
  values: Row;
  record?: Row;
  errors?: Record<string, string>;
  editing?: boolean;
  disabled?: boolean;
  onChange: (values: Row) => void;
}

/** Renders form sections from field definitions. */
export function FormSections({ sections, columns = 2, layout = "stacked", values, record, errors = {}, editing = false, disabled, onChange }: Props) {
  const fields = allFields(sections);
  return (
    <>
      {sections.map((section, i) => {
        const visible = section.fields.filter((f) => isVisible(f, values, editing));
        if (visible.length === 0) return null;
        const span = 12 / (section.columns ?? columns);
        return (
          <div key={section.title ?? i}>
            {section.title && <h3 className="section-title">{section.title}</h3>}
            <div className={layout === "horizontal" ? "form-grid form-horizontal" : "form-grid"}>
              {visible.map((field) => (
                <FormField
                  key={field.key}
                  field={field}
                  span={field.span ?? span}
                  values={values}
                  record={record}
                  error={errors[field.key]}
                  disabled={disabled || (editing && field.lockedOnEdit)}
                  onChange={(value, option) => onChange(applyChange(fields, values, field, value, option))}
                />
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

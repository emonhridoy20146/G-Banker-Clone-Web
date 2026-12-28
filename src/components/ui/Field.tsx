"use client";

import { useId } from "react";
import type { FieldDef } from "@/config/types";
import { dependencyParam, staticOptions, toOption, useOptions, type Option } from "@/lib/options";
import { useData } from "@/lib/useApi";
import { getPath, setPath, type Row } from "@/lib/util";
import { Autocomplete } from "./Autocomplete";
import { DateInput } from "./DateInput";
import { ImageInput } from "./ImageInput";

/** Applies one field change: sets the value, clears dependent selects, copies `fill` fields. */
export function applyChange(fields: FieldDef[], values: Row, field: FieldDef, value: unknown, option?: Option | null): Row {
  let next = setPath(values, field.key, value);
  const clearChildren = (parentKey: string) => {
    for (const f of fields) {
      if (f.dependsOn === parentKey && getPath(next, f.key) !== null && getPath(next, f.key) !== undefined) {
        next = setPath(next, f.key, null);
        clearChildren(f.key);
      }
    }
  };
  clearChildren(field.key);
  if (field.fill && option?.row) {
    for (const [target, from] of Object.entries(field.fill)) next = setPath(next, target, getPath(option.row, from) ?? null);
  }
  return next;
}

/** Label of an autocomplete's current value, from the object the API embeds next to the id. */
function embeddedLabel(record: Row | undefined, key: string): string | undefined {
  if (!record) return undefined;
  const obj = getPath(record, key.replace(/Id$/, ""));
  if (obj && typeof obj === "object") return toOption(obj as Row).label;
  return undefined;
}

interface InputProps {
  field: FieldDef;
  values: Row;
  /** Loaded record (edit forms), for autocomplete labels. */
  record?: Row;
  onChange: (value: unknown, option?: Option | null) => void;
  disabled?: boolean;
  id?: string;
}

function SelectInput({ field, values, onChange, disabled, id }: InputProps) {
  const parent = field.dependsOn ? getPath(values, field.dependsOn) : undefined;
  const fixed = field.options || field.optionsFrom;
  const loaded = useOptions(fixed ? undefined : field.source, field.dependsOn, parent, field.dependsParam);
  const fromPath = field.optionsFrom ? field.optionsFrom.path(values) : null;
  const derived = useData<unknown>(fromPath);
  const options = field.options
    ? staticOptions(field.options)
    : field.optionsFrom
      ? derived.data !== undefined && fromPath
        ? field.optionsFrom.map(derived.data)
        : []
      : loaded.options;
  const value = getPath(values, field.key);
  const empty = field.emptyLabel === undefined ? "Please Select" : field.emptyLabel;
  return (
    <select
      id={id}
      className="form-control"
      disabled={disabled}
      value={value === null || value === undefined ? "" : String(value)}
      onChange={(e) => {
        const option = options.find((o) => String(o.value) === e.target.value) ?? null;
        onChange(option ? option.value : null, option);
      }}
    >
      {empty !== false && <option value="">{loaded.loading || derived.loading ? "Loading…" : empty}</option>}
      {options.map((o) => (
        <option key={String(o.value)} value={String(o.value)}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function FieldInput(props: InputProps) {
  const { field, values, record, onChange, disabled, id } = props;
  const value = field.compute ? field.compute(values) : getPath(values, field.key);
  const text = value === null || value === undefined ? "" : String(value);
  const common = { id, disabled, placeholder: field.placeholder };

  switch (field.type ?? "text") {
    case "select":
      return <SelectInput {...props} />;
    case "autocomplete": {
      const parent = field.dependsOn ? getPath(values, field.dependsOn) : undefined;
      const params = field.dependsOn
        ? { [field.dependsParam ?? dependencyParam(field.dependsOn)]: parent as string | number | undefined }
        : undefined;
      return (
        <Autocomplete
          {...common}
          source={field.source ?? ""}
          value={value as string | number | null}
          label={embeddedLabel(record, field.key)}
          params={params}
          onSelect={(option) => onChange(option ? option.value : null, option)}
        />
      );
    }
    case "date":
      return <DateInput {...common} value={text || null} onChange={onChange} />;
    case "bool":
      return (
        <input id={id} type="checkbox" disabled={disabled} checked={value === true} onChange={(e) => onChange(e.target.checked)} />
      );
    case "radio":
      return (
        <div>
          {staticOptions(field.options ?? []).map((o) => (
            <label key={String(o.value)} className="radio-inline">
              <input
                type="radio"
                name={id}
                disabled={disabled}
                checked={String(value ?? "") === String(o.value)}
                onChange={() => onChange(o.value)}
              />
              {o.label}
            </label>
          ))}
        </div>
      );
    case "textarea":
      return <textarea {...common} className="form-control" rows={2} value={text} onChange={(e) => onChange(e.target.value)} />;
    case "int":
      return (
        <input
          {...common}
          className="form-control"
          type="number"
          step={1}
          value={text}
          onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        />
      );
    case "money":
    case "decimal":
      return (
        <input
          {...common}
          className="form-control"
          inputMode="decimal"
          value={text}
          onChange={(e) => {
            if (/^-?\d*\.?\d*$/.test(e.target.value)) onChange(e.target.value);
          }}
        />
      );
    case "image":
      return (
        <ImageInput
          id={id}
          disabled={disabled}
          value={value instanceof File ? value : null}
          currentUrl={field.previewKey ? (getPath(record ?? values, field.previewKey) as string | null) : null}
          captureLabel={field.captureLabel}
          onChange={onChange}
        />
      );
    case "time":
      return <input {...common} className="form-control" type="time" value={text} onChange={(e) => onChange(e.target.value || null)} />;
    case "password":
      return (
        <input
          {...common}
          className="form-control"
          type="password"
          autoComplete="new-password"
          value={text}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "email":
      return <input {...common} className="form-control" type="email" value={text} onChange={(e) => onChange(e.target.value)} />;
    default:
      return <input {...common} className="form-control" type="text" value={text} onChange={(e) => onChange(e.target.value)} />;
  }
}

interface FormFieldProps extends Omit<InputProps, "id"> {
  error?: string;
  /** Twelfths of the row. */
  span: number;
}

export function FormField({ field, error, span, disabled, ...rest }: FormFieldProps) {
  const id = useId();
  const off = disabled || field.readOnly || (field.enabledWhen ? !field.enabledWhen(rest.values) : false);
  return (
    <div className={error ? "form-group has-error" : "form-group"} style={{ gridColumn: `span ${span}` }}>
      <label htmlFor={id}>
        {field.label}
        {field.required && <span className="required">*</span>}
      </label>
      <div>
        <FieldInput field={field} id={id} disabled={off} {...rest} />
        {field.help && <div className="help-block">{field.help}</div>}
        {error && <div className="field-error">{error}</div>}
      </div>
    </div>
  );
}

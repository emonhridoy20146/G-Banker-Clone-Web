import type { Option } from "@/lib/options";
import type { ColumnDef, ColumnType, FieldDef } from "./types";

type Extra = Partial<FieldDef>;

/** Short builders so a screen's field list reads like the page inventory. */
export const f = {
  text: (key: string, label: string, extra: Extra = {}): FieldDef => ({ key, label, type: "text", ...extra }),
  int: (key: string, label: string, extra: Extra = {}): FieldDef => ({ key, label, type: "int", ...extra }),
  money: (key: string, label: string, extra: Extra = {}): FieldDef => ({ key, label, type: "money", ...extra }),
  decimal: (key: string, label: string, extra: Extra = {}): FieldDef => ({ key, label, type: "decimal", ...extra }),
  date: (key: string, label: string, extra: Extra = {}): FieldDef => ({ key, label, type: "date", ...extra }),
  time: (key: string, label: string, extra: Extra = {}): FieldDef => ({ key, label, type: "time", ...extra }),
  bool: (key: string, label: string, extra: Extra = {}): FieldDef => ({ key, label, type: "bool", ...extra }),
  area: (key: string, label: string, extra: Extra = {}): FieldDef => ({ key, label, type: "textarea", ...extra }),
  /** Select fed by a contract path (`offices`, `lookups/gender`). */
  select: (key: string, label: string, source: string, extra: Extra = {}): FieldDef => ({ key, label, type: "select", source, ...extra }),
  /** Select with fixed options. */
  choice: (key: string, label: string, options: (Option | string | number)[], extra: Extra = {}): FieldDef => ({
    key,
    label,
    type: "select",
    options,
    ...extra,
  }),
  radio: (key: string, label: string, options: (Option | string | number)[], extra: Extra = {}): FieldDef => ({ key, label, type: "radio", options, ...extra }),
  /** Type-ahead picker. */
  ac: (key: string, label: string, source: string, extra: Extra = {}): FieldDef => ({ key, label, type: "autocomplete", source, ...extra }),
};

export const opt = (value: string | number, label: string): Option => ({ value, label });

export const c = (key: string, label: string, type?: ColumnType, extra: Partial<ColumnDef> = {}): ColumnDef => ({
  key,
  label,
  type,
  ...extra,
});

/* ---- fields that repeat on many screens ---- */

export const officeField = (label = "OfficeID", extra: Extra = {}): FieldDef =>
  f.select("officeId", label, "offices", { default: "currentOffice", emptyLabel: "Please Select", ...extra });

export const centerField = (label = "Samity ID", extra: Extra = {}): FieldDef =>
  f.select("centerId", label, "centers", { dependsOn: "officeId", ...extra });

/** Samity select for forms without an office field (the current office's samities). */
export const ownCenterField = (label = "Samity", extra: Extra = {}): FieldDef => f.select("centerId", label, "centers", extra);

export const memberField = (label = "Member", extra: Extra = {}): FieldDef =>
  f.ac("memberId", label, "members/search", { dependsOn: "centerId", placeholder: "Type member code or name", ...extra });

export const dateRange = (): FieldDef[] => [
  f.date("dateFrom", "Date From", { default: "businessDate" }),
  f.date("dateTo", "Date To", { default: "businessDate" }),
];

export const TRANS_TYPES = [opt("cash", "Cash"), opt("bank", "Bank")];
export const ACTIVE_STATUS = [opt("active", "Active"), opt("inactive", "Inactive")];
export const WEEKDAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((d, i) => opt(i, d));
export const isBank = (v: Record<string, unknown>) => v.transType === "bank";

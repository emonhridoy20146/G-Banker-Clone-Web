import type { ComponentType, ReactNode } from "react";
import type { Option } from "@/lib/options";
import type { Row } from "@/lib/util";

export type FieldType =
  | "text"
  | "int"
  | "money"
  | "decimal"
  | "date"
  | "time"
  | "bool"
  | "select"
  | "autocomplete"
  | "textarea"
  | "password"
  | "email"
  | "radio"
  | "image";

export interface FieldDef {
  /** jsonKey of the API body; dot paths allowed (`presentAddress.countryId`). */
  key: string;
  /** Exact label of the reference screen. */
  label: string;
  type?: FieldType;
  required?: boolean;
  readOnly?: boolean;
  /** Not sent to the API (helper inputs such as the samity that narrows a member search). */
  transient?: boolean;
  /** Contract path of the option list: `offices`, `lookups/gender`, `centers`, `members/search`. */
  source?: string;
  options?: (Option | string | number)[];
  /** Key of the field whose value filters this one's options. */
  dependsOn?: string;
  /** Query parameter for the parent value when it is not the parent's own key. */
  dependsParam?: string;
  /** First option of a select ("Please Select" by default; `false` for none). */
  emptyLabel?: string | false;
  placeholder?: string;
  /** `businessDate` and `currentOffice` are resolved from the session. */
  default?: unknown;
  /** Width in twelfths of the form row. */
  span?: number;
  visibleWhen?: (values: Row) => boolean;
  enabledWhen?: (values: Row) => boolean;
  /** Other fields to fill from the chosen option's row: `{ interestRate: "scRate" }`. */
  fill?: Record<string, string>;
  help?: string;
  /** Decimal places for `decimal`. */
  digits?: number;
  /** Shown only on the edit form. */
  editOnly?: boolean;
  /** Read-only on the edit form. */
  lockedOnEdit?: boolean;
  /**
   * Options read from a non-list endpoint that depends on other fields, e.g. a member's loans from
   * `members/{id}/summary`. `path` returns null while a dependency is empty.
   */
  optionsFrom?: { path: (values: Row) => string | null; map: (data: unknown) => Option[] };
  /** Read-only value calculated from the other fields (Age, Total …); not sent. */
  compute?: (values: Row) => unknown;
  /** `image` fields: sub-path the file is PUT to after the record is saved (`photo` → `members/{id}/photo`). */
  uploadPath?: string;
  /** `image` fields: key of the record's current image URL (`photoUrl`). */
  previewKey?: string;
  /** `image` fields: label of the webcam button (`Capture Image`). */
  captureLabel?: string;
}

/** Loads data when some fields change and merges the result into the form (calculated read-only boxes). */
export interface FormEffect {
  /** Field keys whose change re-runs the effect. */
  deps: string[];
  /** Contract path to call. */
  path: string | ((values: Row) => string);
  /** `GET` with `params` as the query (default) or `POST` with them as the body. */
  method?: "GET" | "POST";
  /** Query parameters; `null` skips the call (a dependency is still empty). */
  params: (values: Row) => Record<string, string | number | null | undefined> | null;
  /** Values to merge from the response's `data`. */
  apply: (data: unknown, values: Row) => Row;
}

export interface FormExtraProps {
  values: Row;
  onChange: (values: Row) => void;
  disabled?: boolean;
  record?: Row;
  editing: boolean;
}

export interface FormSection {
  title?: string;
  /** Fields per row when a field has no `span` (default: the form's `columns`). */
  columns?: 1 | 2 | 3 | 4;
  fields: FieldDef[];
}

export type ColumnType = "text" | "money" | "date" | "datetime" | "bool" | "image" | "sl" | "status";

export interface ColumnDef {
  /** jsonKey of the row; dot paths allowed (`center.code`). */
  key: string;
  label: string;
  type?: ColumnType;
  sortable?: boolean;
  align?: "left" | "right" | "center";
  /** Text for `bool` columns: `["Active", "In Active"]`. */
  labels?: [string, string];
  render?: (row: Row, index: number) => ReactNode;
}

export interface ListDef {
  title: string;
  columns: ColumnDef[];
  /** Options of the "Filter By" select after "View All"; presence shows the filter row. */
  filterBy?: Option[];
  /** A bare search box without the "Filter By" select. */
  search?: { label?: string; placeholder?: string };
  /** Typed filters (`dateFrom`, `centerId` …) sent as query parameters. */
  filters?: FieldDef[];
  /** Fixed query parameters (`status=pending`). */
  query?: Record<string, string | number | boolean>;
  /** Label of the create button; `false` hides it. */
  addLabel?: string | false;
  canEdit?: boolean;
  canDelete?: boolean;
  pageSize?: number;
  /** Buttons under the grid that open a report (`Product Info`). */
  reportButtons?: { label: string; report: string }[];
  /** Buttons under the grid that POST to an endpoint (`PostToLedger`). */
  actions?: { label: string; post: string; confirm?: string }[];
}

export interface FormDef {
  title: string;
  editTitle?: string;
  saveLabel?: string;
  /** Default number of fields per row. */
  columns?: 1 | 2 | 3 | 4;
  /** `horizontal` puts the label left of the input (MRA forms). */
  layout?: "stacked" | "horizontal";
  sections: FormSection[];
  /** HTTP method of the edit save (default `PUT`). */
  updateMethod?: "PUT" | "PATCH";
  /** Last change to the body before it is sent. */
  toBody?: (values: Row) => Row;
  effects?: FormEffect[];
  /** Hand-written part shown under the sections (nominee rows, employment table …). */
  extra?: ComponentType<FormExtraProps>;
  /** Body keys the `extra` component owns (`nominees`, `employment`): loaded from the record and sent on save. */
  extraKeys?: string[];
  /** Extra check before saving; returns a message to show, or null. */
  check?: (values: Row) => string | null;
  /** Content to the right of the form (member photo and signature). */
  aside?: ComponentType<FormExtraProps>;
}

export interface CrudPage {
  kind: "crud";
  /** Web route of the list; the form lives at `{route}/new` and `{route}/{id}/edit`. */
  route: string;
  /** REST resource under `/api/v1`. */
  api: string;
  /** Breadcrumb after "Home", as the reference shows it (`["Product", "Index"]`). */
  crumbs?: string[];
  list: ListDef;
  form?: FormDef;
  /** The route shows the create form itself (no list); after a save the form is cleared. */
  formOnly?: boolean;
}

export interface CustomPage {
  kind: "custom";
  route: string;
  title: string;
  crumbs?: string[];
  /** Also serve sub-paths (`{route}/new`, `{route}/{id}/edit`); the rest is passed as `subPath`. */
  prefix?: boolean;
  component: ComponentType<{ subPath: string[] }>;
}

export interface ProcessPage {
  kind: "process";
  route: string;
  slug: string;
  title: string;
  fields?: FieldDef[];
  /** Extra button that runs the process with `preview: true`. */
  preview?: boolean;
  confirm?: string;
}

export type PageDef = CrudPage | CustomPage | ProcessPage;

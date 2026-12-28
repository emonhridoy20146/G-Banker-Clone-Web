"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import type { Row } from "./util";

export interface Option {
  value: string | number;
  label: string;
  /** The source row, for forms that copy other fields from the chosen item. */
  row?: Row;
}

/** Query parameter a child select sends for its parent value. */
export function dependencyParam(dependsOn: string): string {
  const key = dependsOn.split(".").pop() ?? dependsOn;
  if (key === "zoneId" || key === "areaId" || key === "headOfficeId") return "parentId";
  return key;
}

export function toOption(row: Row): Option {
  const value = (row.id ?? row.code ?? row.value ?? "") as string | number;
  const code = row.code as string | undefined;
  const name = (row.name ?? row.label ?? row.fullName) as string | undefined;
  const isLookup = row.id === undefined;
  const label = isLookup ? String(name ?? code ?? value) : code && name ? `${code} - ${name}` : String(name ?? code ?? value);
  return { value, label, row };
}

const cache = new Map<string, Promise<Option[]>>();

/** Small master lists never change inside a session; lists that do are fetched fresh. */
function cacheable(source: string): boolean {
  return source.startsWith("lookups/") || source.startsWith("geo/");
}

export function loadOptions(source: string, dep?: { param: string; value: unknown }): Promise<Option[]> {
  const params: Record<string, string> = {};
  if (dep) params[dep.param] = String(dep.value);
  if (!cacheable(source)) params.all = "true";
  const key = `${source}|${JSON.stringify(params)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const promise = api.get<Row[]>(source, params).then((rows) => (Array.isArray(rows) ? rows.map(toOption) : []));
  if (cacheable(source)) {
    cache.set(key, promise);
    promise.catch(() => cache.delete(key));
  }
  return promise;
}

export function staticOptions(options: (Option | string | number)[]): Option[] {
  return options.map((o) => (typeof o === "object" ? o : { value: o, label: String(o) }));
}

interface OptionsState {
  key: string;
  options: Option[];
}

/**
 * Options of a select. `source` is a contract path (`offices`, `lookups/gender`,
 * `centers`); with `dependsOn` the list is empty until the parent has a value.
 */
export function useOptions(
  source: string | undefined,
  dependsOn?: string,
  parentValue?: unknown,
  dependsParam?: string,
): { options: Option[]; loading: boolean } {
  const waiting = !!dependsOn && (parentValue === undefined || parentValue === null || parentValue === "");
  const key = !source || waiting ? "" : `${source}|${dependsOn ?? ""}|${String(parentValue ?? "")}`;
  const [state, setState] = useState<OptionsState>({ key: "", options: [] });

  useEffect(() => {
    if (!key || !source) return;
    let alive = true;
    const dep = dependsOn ? { param: dependsParam ?? dependencyParam(dependsOn), value: parentValue } : undefined;
    loadOptions(source, dep)
      .then((options) => alive && setState({ key, options }))
      .catch(() => alive && setState({ key, options: [] }));
    return () => {
      alive = false;
    };
  }, [key, source, dependsOn, dependsParam, parentValue]);

  if (!key) return { options: [], loading: false };
  return { options: state.key === key ? state.options : [], loading: state.key !== key };
}

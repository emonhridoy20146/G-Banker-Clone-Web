"use client";

import { useEffect, useRef } from "react";
import type { FormEffect } from "@/config/types";
import { api } from "@/lib/api";
import { getPath, type Row } from "@/lib/util";

/**
 * Runs each effect when one of its dependency fields changes and merges the loaded values into the form.
 * Used for calculated read-only boxes: next account number, loan quote, member's loan figures …
 */
export function useFormEffects(effects: FormEffect[] | undefined, values: Row | null, update: (patch: (v: Row) => Row) => void): void {
  const last = useRef<string[]>([]);
  const updateRef = useRef(update);
  useEffect(() => {
    updateRef.current = update;
  }, [update]);

  const signature = (effects ?? []).map((e) => JSON.stringify(e.deps.map((d) => (values ? getPath(values, d) : null))));
  const key = signature.join("|");

  useEffect(() => {
    if (!effects || !values) return;
    const controllers: { cancelled: boolean }[] = [];
    effects.forEach((effect, i) => {
      if (last.current[i] === signature[i]) return;
      const first = last.current[i] === undefined;
      last.current[i] = signature[i];
      const params = effect.params(values);
      // On an edit form's first render the record already carries the values; only react to changes.
      if (!params || (first && effect.deps.every((d) => getPath(values, d) === null || getPath(values, d) === undefined))) return;
      const token = { cancelled: false };
      controllers.push(token);
      const path = typeof effect.path === "function" ? effect.path(values) : effect.path;
      (effect.method === "POST" ? api.post<unknown>(path, params) : api.get<unknown>(path, params))
        .then((data) => {
          if (!token.cancelled) updateRef.current((v) => ({ ...v, ...effect.apply(data, v) }));
        })
        .catch(() => {
          /* the boxes stay as they were; saving reports any real problem */
        });
    });
    return () => controllers.forEach((c) => (c.cancelled = true));
    // `key` captures every dependency value; `values` itself changes on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, effects]);
}

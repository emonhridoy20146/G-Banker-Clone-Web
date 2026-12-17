"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type ApiError, type Params } from "./api";

interface State<T> {
  key: string;
  body?: T;
  error?: ApiError;
}

export interface ApiResult<T> {
  /** Whole response body (`{ data, meta }`). */
  body: T | undefined;
  error: ApiError | undefined;
  loading: boolean;
  reload: () => void;
}

/**
 * Loads `GET path?params` and reloads when either changes. Pass `null` to skip.
 * The previous body stays available while the next one loads, so grids do not flicker.
 */
export function useApi<T>(path: string | null, params?: Params, reloadKey: number = 0): ApiResult<T> {
  const [nonce, setNonce] = useState(0);
  const paramsKey = JSON.stringify(params ?? {});
  const key = path === null ? "" : `${path}|${paramsKey}|${nonce}|${reloadKey}`;
  const [state, setState] = useState<State<T>>({ key: "" });

  useEffect(() => {
    if (path === null) return;
    let alive = true;
    api
      .getRaw<T>(path, JSON.parse(paramsKey) as Params)
      .then((body) => {
        if (alive) setState({ key, body });
      })
      .catch((error: ApiError) => {
        if (alive) setState({ key, error });
      });
    return () => {
      alive = false;
    };
  }, [path, paramsKey, key]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const current = path !== null;
  return {
    body: current ? state.body : undefined,
    error: current && state.key === key ? state.error : undefined,
    loading: current && state.key !== key,
    reload,
  };
}

/** Same as `useApi` but unwraps `body.data`. */
export function useData<T>(path: string | null, params?: Params, reloadKey = 0): Omit<ApiResult<T>, "body"> & { data: T | undefined } {
  const { body, ...rest } = useApi<{ data: T }>(path, params, reloadKey);
  return { data: body?.data, ...rest };
}

"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api, getTokens, setTokens, type ApiError } from "./api";

export interface MenuNode {
  key: string;
  name: string;
  route: string | null;
  level?: "readonly" | "full";
  children?: MenuNode[];
}

export interface OfficeRef {
  id: number;
  code: string;
  name: string;
  level?: number;
}

export interface Me {
  user: { id: number; username: string; fullName: string; email: string | null; role: { id: number; name: string }; isPlatformAdmin?: boolean };
  organization: { id: number; code?: string; name: string; appTitle: string; logoUrl: string | null; copyright: string | null };
  office: OfficeRef;
  businessDay: {
    transactionDate: string | null;
    weekday: string | null;
    lastDayEnd: string | null;
    status: "open" | "closed" | "not_started";
  };
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  offices: OfficeRef[];
  needsOfficeSelection: boolean;
}

interface Session {
  me: Me;
  menu: MenuNode[];
  /** Reloads `/auth/me` (after a process changes the business day). */
  refresh: () => void;
  logout: () => Promise<void>;
}

const SessionContext = createContext<Session | null>(null);

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "MicroFin Banker";
const OFFICES_KEY = "mfb.offices";

const ORG_CODE_KEY = "mfb.orgCode";

/** Organisation code used at the last successful login (several NGOs can share one installation). */
export function savedOrgCode(): string {
  return typeof window === "undefined" ? "" : (window.localStorage.getItem(ORG_CODE_KEY) ?? "");
}

export async function login(username: string, password: string, orgCode = ""): Promise<LoginResult> {
  const body = orgCode ? { orgCode, username, password } : { username, password };
  const result = await api.post<LoginResult>("auth/login", body, { anonymous: true });
  if (orgCode) window.localStorage.setItem(ORG_CODE_KEY, orgCode);
  else window.localStorage.removeItem(ORG_CODE_KEY);
  setTokens({ accessToken: result.accessToken, refreshToken: result.refreshToken });
  window.sessionStorage.setItem(OFFICES_KEY, JSON.stringify(result.offices ?? []));
  return result;
}

export async function selectOffice(officeId: number): Promise<void> {
  const result = await api.post<LoginResult>("auth/select-office", { officeId });
  setTokens({ accessToken: result.accessToken, refreshToken: result.refreshToken });
}

/** Offices returned by the last login, for the Select Office page. */
export function loginOffices(): OfficeRef[] {
  try {
    return JSON.parse(window.sessionStorage.getItem(OFFICES_KEY) ?? "[]") as OfficeRef[];
  } catch {
    return [];
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [menu, setMenu] = useState<MenuNode[]>([]);
  const [error, setError] = useState<ApiError | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!getTokens()) {
      router.replace("/login");
      return;
    }
    let alive = true;
    Promise.all([api.get<Me>("auth/me"), api.get<MenuNode[]>("auth/menu")])
      .then(([m, tree]) => {
        if (!alive) return;
        setMe(m);
        setMenu(tree);
        setError(null);
      })
      .catch((e: ApiError) => {
        if (!alive) return;
        // A token that may only select an office is rejected here with 403.
        if (e.status === 403) router.replace("/select-office");
        else if (e.status !== 401) setError(e);
      });
    return () => {
      alive = false;
    };
  }, [router, nonce]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);
  const logout = useCallback(async () => {
    const tokens = getTokens();
    try {
      if (tokens) await api.post("auth/logout", { refreshToken: tokens.refreshToken });
    } catch {
      /* the session is dropped locally either way */
    }
    setTokens(null);
    router.replace("/login");
  }, [router]);

  const value = useMemo(() => (me ? { me, menu, refresh, logout } : null), [me, menu, refresh, logout]);

  if (error) {
    return (
      <div className="boot-screen">
        <div className="alert alert-danger">
          <strong>Cannot load the application.</strong> {error.message}
          <div style={{ marginTop: 10 }}>
            <button className="btn btn-default" onClick={refresh}>
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (!value) return <div className="boot-screen">Loading…</div>;
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}

function findByRoute(nodes: MenuNode[], pathname: string, best: MenuNode | null = null): MenuNode | null {
  for (const node of nodes) {
    if (node.route && (pathname === node.route || pathname.startsWith(`${node.route}/`))) {
      if (!best || (best.route?.length ?? 0) < node.route.length) best = node;
    }
    if (node.children) best = findByRoute(node.children, pathname, best);
  }
  return best;
}

/** Menu entry that owns a pathname (longest route prefix). */
export function useMenuNode(pathname: string): MenuNode | null {
  const { menu } = useSession();
  return useMemo(() => findByRoute(menu, pathname), [menu, pathname]);
}

/** `false` when the page is granted read-only: hide Add New, Edit, Delete, Save. */
export function useCanWrite(pathname: string): boolean {
  const node = useMenuNode(pathname);
  return node?.level !== "readonly";
}

"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Brand } from "@/components/shell/TopBar";
import { ApiError, errorMessage } from "@/lib/api";
import { APP_NAME, login, savedOrgCode } from "@/lib/auth";

const noSubscription = () => () => {};

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  // The remembered code comes from localStorage, which does not exist while the page is prerendered.
  const saved = useSyncExternalStore(noSubscription, savedOrgCode, () => "");
  const [typed, setOrgCode] = useState<string | null>(null);
  const [asked, setAskOrg] = useState(false);
  const orgCode = typed ?? saved;
  const askOrg = asked || saved !== "";
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await login(username.trim(), password, orgCode.trim().toUpperCase());
      router.replace(result.needsOfficeSelection ? "/select-office" : "/");
    } catch (err) {
      // The same user name exists in more than one organisation: ask which one.
      if (err instanceof ApiError && err.details.some((d) => d.rule === "ORG_REQUIRED")) {
        setAskOrg(true);
        setError("This user name is used in more than one organisation. Type your Organization Code.");
      } else setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <main className="login-page">
      <form className="login-box" onSubmit={submit}>
        <Brand title={APP_NAME} />
        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}
        {askOrg && (
          <div className="form-group">
            <label htmlFor="orgCode">Organization Code</label>
            <input id="orgCode" className="form-control" autoComplete="organization" value={orgCode} onChange={(e) => setOrgCode(e.target.value)} />
          </div>
        )}
        <div className="form-group">
          <label htmlFor="username">User Name</label>
          <input
            id="username"
            className="form-control"
            autoComplete="username"
            autoFocus
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            className="form-control"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Signing in…" : "Login"}
        </button>
        {!askOrg && (
          <button type="button" className="btn btn-link btn-xs" style={{ marginTop: 8 }} onClick={() => setAskOrg(true)}>
            Sign in with an organization code
          </button>
        )}
      </form>
    </main>
  );
}

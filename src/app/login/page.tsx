"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Brand } from "@/components/shell/TopBar";
import { errorMessage } from "@/lib/api";
import { APP_NAME, login } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await login(username.trim(), password);
      router.replace(result.needsOfficeSelection ? "/select-office" : "/");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-wrap">
        <Brand title={APP_NAME} />
        <form className="login-box" onSubmit={submit}>
          <div className={error ? "alert alert-danger" : "alert alert-info"} role={error ? "alert" : undefined}>
            {error ?? "Please login with your Username and Password."}
          </div>
          <div className="input-icon">
            <span className="input-icon-addon" aria-hidden="true">
              <UserIcon />
            </span>
            <input
              id="username"
              className="form-control"
              aria-label="User Name"
              placeholder="User Name"
              autoComplete="username"
              autoFocus
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="input-icon password-field">
            <span className="input-icon-addon" aria-hidden="true">
              <LockIcon />
            </span>
            <input
              id="password"
              className="form-control"
              aria-label="Password"
              placeholder="Password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              title={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
            >
              <EyeIcon off={showPassword} />
            </button>
          </div>
          <button type="submit" className="btn btn-primary login-submit" disabled={busy}>
            {busy ? "Signing in…" : "Login"}
          </button>
          <button type="button" className="btn btn-link login-forgot" onClick={() => setForgot((v) => !v)}>
            Forgot Password
          </button>
          {forgot && (
            <p className="text-muted login-forgot-note">
              Please ask your administrator to reset your password from Security › User List.
            </p>
          )}
        </form>
        <p className="login-copyright">
          Copyright © {APP_NAME} {new Date().getFullYear()}
        </p>
      </div>
    </main>
  );
}

const ICON_PROPS = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true } as const;

function UserIcon() {
  return (
    <svg {...ICON_PROPS}>
      <circle cx="12" cy="7" r="5" />
      <path d="M2 23c0-5.5 4.5-9 10-9s10 3.5 10 9z" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M7 10V7a5 5 0 0 1 10 0v3h-2V7a3 3 0 0 0-6 0v3z" />
      <rect x="4" y="10" width="16" height="13" rx="2" />
    </svg>
  );
}

/** Eye icon for the show / hide password button; crossed out while the password is visible. */
function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {off && <line x1="3" y1="3" x2="21" y2="21" />}
    </svg>
  );
}

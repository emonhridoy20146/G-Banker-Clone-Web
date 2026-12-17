"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Brand } from "@/components/shell/TopBar";
import { api, errorMessage, getTokens, setTokens } from "@/lib/api";
import { APP_NAME, loginOffices, selectOffice, type OfficeRef } from "@/lib/auth";

/** Shown after login when the user is mapped to more than one office, and from the "Select Office" menu. */
export default function SelectOfficePage() {
  const router = useRouter();
  const [offices, setOffices] = useState<OfficeRef[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  useEffect(() => {
    if (!getTokens()) {
      router.replace("/login");
      return;
    }
    const fromLogin = loginOffices();
    if (fromLogin.length) {
      // Read from sessionStorage after mount so the server and client render the same markup.
      queueMicrotask(() => setOffices(fromLogin));
      return;
    }
    let alive = true;
    api
      .get<OfficeRef[]>("auth/offices")
      .then((list) => alive && setOffices(list))
      .catch((e) => {
        if (!alive) return;
        setOffices([]);
        setError(errorMessage(e));
      });
    return () => {
      alive = false;
    };
  }, [router]);

  const choose = async (office: OfficeRef) => {
    setBusy(office.id);
    setError(null);
    try {
      await selectOffice(office.id);
      router.replace("/");
    } catch (e) {
      setError(errorMessage(e));
      setBusy(null);
    }
  };

  return (
    <main className="login-page">
      <div className="login-box">
        <Brand title={APP_NAME} />
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>Select Office</h3>
        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}
        {!offices && <p className="spinner-note">Loading…</p>}
        {offices?.length === 0 && !error && <p className="text-muted">No office is mapped to this user.</p>}
        <ul className="office-list">
          {offices?.map((o) => (
            <li key={o.id}>
              <button type="button" className="btn btn-default" disabled={busy !== null} onClick={() => choose(o)}>
                {o.code} - {o.name}
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="btn btn-link"
          style={{ marginTop: 12 }}
          onClick={() => {
            setTokens(null);
            router.replace("/login");
          }}
        >
          Logout
        </button>
      </div>
    </main>
  );
}

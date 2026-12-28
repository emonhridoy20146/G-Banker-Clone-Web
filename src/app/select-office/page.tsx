"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, errorMessage, getTokens, setTokens } from "@/lib/api";
import { loginOffices, selectOffice, type OfficeRef } from "@/lib/auth";

/** Shown after login when the user is mapped to more than one office, and from the "Select Office" menu. */
export default function SelectOfficePage() {
  const router = useRouter();
  const [offices, setOffices] = useState<OfficeRef[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);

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

  const chosenId = picked ?? offices?.[0]?.id ?? null;

  const choose = async () => {
    if (chosenId === null) return;
    setBusy(true);
    setError(null);
    try {
      await selectOffice(chosenId);
      router.replace("/");
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  const cancel = () => {
    setTokens(null);
    router.replace("/login");
  };

  return (
    <main className="modal-backdrop office-picker">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="office-picker-title">
        <div className="modal-header">
          <h4 id="office-picker-title">Select office to work on.</h4>
          <button type="button" aria-label="Close" onClick={cancel}>
            ×
          </button>
        </div>
        <div className="modal-body">
          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}
          {!offices && <p className="spinner-note">Loading…</p>}
          {offices?.length === 0 && !error && <p className="text-muted">No office is mapped to this user.</p>}
          {!!offices?.length && (
            <div className="office-picker-row">
              <label htmlFor="office">Office:</label>
              <select
                id="office"
                className="form-control"
                value={chosenId ?? ""}
                onChange={(e) => setPicked(Number(e.target.value))}
                autoFocus
              >
                {offices.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.code} - {o.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-primary" disabled={busy || chosenId === null} onClick={choose}>
            {busy ? "Opening…" : "Ok"}
          </button>
          <button type="button" className="btn btn-default" onClick={cancel}>
            Cancel
          </button>
        </div>
      </div>
    </main>
  );
}

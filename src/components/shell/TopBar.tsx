"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { UserIcon } from "@/components/ui/Icons";
import { APP_NAME, useSession } from "@/lib/auth";
import { formatDate, formatDateLong, weekdayOf } from "@/lib/format";

/** The organisation's title from the API; the old placeholder product name counts as not set. */
const PLACEHOLDER_TITLE = "MicroFin Banker";
const siteTitle = (appTitle?: string | null) => (appTitle && appTitle !== PLACEHOLDER_TITLE ? appTitle : APP_NAME);

export function Brand({ title, logoUrl }: { title: string; logoUrl?: string | null }) {
  return (
    <span className="brand">
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- the organisation's own logo, served by the API
        <img src={logoUrl} alt={title} />
      ) : (
        <>
          <span className="brand-mark">{title.charAt(0)}</span>
          <span>
            {title}
            <small>Micro-finance management</small>
          </span>
        </>
      )}
    </span>
  );
}

export function TopBar() {
  const { me, logout } = useSession();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [open]);

  const { office, organization, businessDay, user } = me;
  const day = businessDay.transactionDate;
  return (
    <header className="topbar">
      <Link href="/" className="brand" aria-label="Home">
        <Brand title={siteTitle(organization.appTitle)} logoUrl={organization.logoUrl} />
      </Link>
      <div className="topbar-office">
        {organization.name}: Office: {office.code} - {office.name}
      </div>
      <div className="user-menu" ref={ref}>
        <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <UserIcon /> {user.fullName} <span className="caret" />
        </button>
        {open && (
          <div className="dropdown" role="menu">
            <div>
              : {office.code}, {office.name}, DashBoardDate:{formatDate(day)}
            </div>
            <div>
              Transaction Date:{day ? formatDateLong(day) : "Not started"} | Day:{businessDay.weekday ?? weekdayOf(day)} | Last Day End:
              {formatDateLong(businessDay.lastDayEnd)} | Office: {office.code} - {office.name}
            </div>
            <button type="button" role="menuitem" onClick={logout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

"use client";

import type { ReactNode } from "react";
import { SessionProvider, useSession } from "@/lib/auth";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

function Footer() {
  const { me } = useSession();
  return (
    <footer className="footer">
      Copyright © <span style={{ color: "var(--link)" }}>{me.organization.copyright || me.organization.name}</span>{" "}
      {new Date().getFullYear()}
    </footer>
  );
}

/** Signed-in layout: top bar, left menu, page, footer. Redirects to the login page without a session. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <TopBar />
      <div className="layout">
        <Sidebar />
        <main className="content">{children}</main>
      </div>
      <Footer />
    </SessionProvider>
  );
}

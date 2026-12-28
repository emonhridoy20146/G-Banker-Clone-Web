"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { catalog } from "@/config/registry";
import { SessionProvider, useMenuNode, useSession } from "@/lib/auth";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

function Footer() {
  const { me } = useSession();
  return (
    <footer className="footer">
      {me.organization.copyright ? (
        // The organisation's own line already reads "Copyright © … 2026".
        <span>{me.organization.copyright}</span>
      ) : (
        <>
          Copyright © <span style={{ color: "var(--link)" }}>{me.organization.name}</span> {new Date().getFullYear()}
        </>
      )}
    </footer>
  );
}

/** Sidebar routes from the page catalog: these are only open when the user's menu grants them. */
const GRANTED_ROUTES = catalog.filter((e) => e.route && e.route !== "/" && e.inSidebar !== false).map((e) => e.route as string);
const isCatalogued = (pathname: string) => GRANTED_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));

/** Pages of the catalog that the user's role does not grant show a notice instead (the API refuses them anyway). */
function PageAccess({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const node = useMenuNode(pathname);
  if (node || !isCatalogued(pathname)) return <>{children}</>;
  return (
    <div className="alert alert-warning" role="alert">
      You do not have access to this page. Ask your administrator to grant it to your role in Security › Security Permission.
    </div>
  );
}

/** Signed-in layout: top bar, left menu, page, footer. Redirects to the login page without a session. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <TopBar />
      <div className="layout">
        <Sidebar />
        <main className="content">
          <PageAccess>{children}</PageAccess>
        </main>
      </div>
      <Footer />
    </SessionProvider>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";

interface Props {
  title: string;
  /** Breadcrumb parts after "Home". */
  crumbs?: string[];
  actions?: ReactNode;
  children: ReactNode;
}

/** Breadcrumb, page title with the action buttons on the right, then the page. */
export function PageFrame({ title, crumbs = [], actions, children }: Props) {
  return (
    <>
      <ol className="breadcrumb">
        <li>
          <Link href="/">Home</Link>
        </li>
        {crumbs.map((c, i) => (
          <li key={`${c}-${i}`}>
            <span style={{ color: "var(--link)" }}>{c}</span>
          </li>
        ))}
      </ol>
      <div className="page-head">
        <h2>{title}</h2>
        <div className="actions">{actions}</div>
      </div>
      {children}
    </>
  );
}

export function Alert({ kind, children }: { kind: "danger" | "success" | "info" | "warning"; children: ReactNode }) {
  return (
    <div className={`alert alert-${kind}`} role={kind === "danger" ? "alert" : "status"}>
      {children}
    </div>
  );
}

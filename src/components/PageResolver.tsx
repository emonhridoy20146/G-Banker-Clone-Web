"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CrudFormPage } from "@/components/crud/CrudFormPage";
import { CrudListPage } from "@/components/crud/CrudListPage";
import { ProcessPage } from "@/components/process/ProcessPage";
import { ReportPage } from "@/components/report/ReportPage";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { resolvePath } from "@/config/registry";

/** Renders the page registered for the current URL (see `src/config/registry.ts`). */
export function PageResolver() {
  const params = useParams<{ path: string[] }>();
  const segments = params.path ?? [];
  const path = segments.join("/");
  const hit = resolvePath(segments);

  switch (hit.kind) {
    case "list":
      return <CrudListPage key={path} page={hit.page} />;
    case "form":
      return <CrudFormPage key={path} page={hit.page} id={hit.id} />;
    case "custom": {
      const Component = hit.page.component;
      return <Component key={path} subPath={hit.subPath} />;
    }
    case "process":
      return <ProcessPage key={path} page={hit.page} />;
    case "report":
      return <ReportPage key={path} slug={hit.slug} group={hit.group} />;
    case "pending":
      return (
        <PageFrame title={hit.entry.name} crumbs={[hit.entry.menu, hit.entry.name]}>
          <Alert kind="info">This page is not built yet. It is on the to-do list in the project README.</Alert>
        </PageFrame>
      );
    default:
      return (
        <PageFrame title="Page not found">
          <Alert kind="warning">
            The page you are looking for does not exist. <Link href="/">Back to Home</Link>
          </Alert>
        </PageFrame>
      );
  }
}

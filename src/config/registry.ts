import pagesCatalog from "../../docs/api-contract/catalog/pages.json";
import { accountsPages } from "./modules/accounts";
import { adminPages } from "./modules/admin";
import { membersPages } from "./modules/members";
import { officesPages } from "./modules/offices";
import { openingPages } from "./modules/opening";
import { processPages } from "./modules/process";
import { setupPages } from "./modules/setup";
import { transactionsPages } from "./modules/transactions";
import { transfersPages } from "./modules/transfers";
import type { CrudPage, CustomPage, PageDef, ProcessPage } from "./types";

/**
 * Every built page of the application. To add a screen, add its definition to the module file
 * under `src/config/modules/` (or a component under `src/components/pages/`) and list the module here.
 */
export const pages: PageDef[] = [...setupPages, ...officesPages, ...membersPages, ...openingPages, ...transactionsPages, ...transfersPages, ...accountsPages, ...processPages, ...adminPages];

export interface CatalogEntry {
  key: string;
  name: string;
  menu: string;
  parentKey: string | null;
  depth: number;
  route: string | null;
  reportSlug?: string;
  /** `false` for pages reached from buttons or the user menu rather than the sidebar. */
  inSidebar?: boolean;
}

export const catalog = pagesCatalog as CatalogEntry[];

export type Resolved =
  | { kind: "list"; page: CrudPage }
  | { kind: "form"; page: CrudPage; id?: string }
  | { kind: "custom"; page: CustomPage; subPath: string[] }
  | { kind: "process"; page: ProcessPage }
  | { kind: "report"; slug: string; group?: string }
  | { kind: "pending"; entry: CatalogEntry }
  | { kind: "not-found" };

const byRoute = new Map(pages.map((p) => [p.route, p]));
const catalogByRoute = new Map(catalog.filter((e) => e.route).map((e) => [e.route as string, e]));
const catalogByKey = new Map(catalog.map((e) => [e.key, e]));

function resolveDef(page: PageDef, subPath: string[]): Resolved | null {
  if (page.kind === "crud") {
    if (subPath.length === 0) return page.formOnly ? { kind: "form", page } : { kind: "list", page };
    if (!page.form) return null;
    if (subPath.length === 1 && subPath[0] === "new") return { kind: "form", page };
    if (subPath.length === 2 && subPath[1] === "edit") return { kind: "form", page, id: subPath[0] };
    return null;
  }
  if (page.kind === "custom") return subPath.length === 0 || page.prefix ? { kind: "custom", page, subPath } : null;
  return subPath.length === 0 ? { kind: "process", page } : null;
}

/** Maps a URL path to the page that renders it. */
export function resolvePath(segments: string[]): Resolved {
  // Longest registered route that is a prefix of the path wins (`/members/approvals` before `/members`).
  for (let n = segments.length; n > 0; n--) {
    const page = byRoute.get(`/${segments.slice(0, n).join("/")}`);
    if (page) {
      const hit = resolveDef(page, segments.slice(n));
      if (hit) return hit;
    }
  }

  const path = `/${segments.join("/")}`;
  const entry = catalogByRoute.get(path);
  if (entry?.reportSlug) {
    return { kind: "report", slug: entry.reportSlug, group: entry.parentKey ? catalogByKey.get(entry.parentKey)?.name : undefined };
  }
  // `/reports/open/{slug}`: report buttons on entry screens ("Product Info", "Collection Info").
  if (segments[0] === "reports" && segments.length === 3) return { kind: "report", slug: segments[2] };
  if (segments[0] === "accounts" && segments[1] === "reports" && segments.length === 3) {
    return { kind: "report", slug: segments[2], group: "Account Reports" };
  }
  if (entry) return { kind: "pending", entry };
  return { kind: "not-found" };
}

import { describe, expect, it } from "vitest";
import { catalog, pages, resolvePath } from "@/config/registry";

const seg = (path: string) => path.split("/").filter(Boolean);

describe("page registry", () => {
  it("has one definition per route", () => {
    const routes = pages.map((p) => p.route);
    expect(routes.length).toBe(new Set(routes).size);
  });

  it("resolves list, create and edit routes of a crud page", () => {
    expect(resolvePath(seg("/setup/products")).kind).toBe("list");
    expect(resolvePath(seg("/setup/products/new"))).toMatchObject({ kind: "form" });
    expect(resolvePath(seg("/setup/products/12/edit"))).toMatchObject({ kind: "form", id: "12" });
  });

  it("serves form-only pages at their route", () => {
    expect(resolvePath(seg("/transfers/disbursements")).kind).toBe("form");
  });

  it("prefers the longest matching route", () => {
    const hit = resolvePath(seg("/members/approvals"));
    expect(hit.kind).toBe("custom");
  });

  it("opens reports from the catalog and report buttons", () => {
    const report = catalog.find((e) => e.reportSlug && e.route);
    expect(resolvePath(seg(report!.route!))).toMatchObject({ kind: "report", slug: report!.reportSlug });
    expect(resolvePath(seg("/reports/open/product-list"))).toMatchObject({ kind: "report", slug: "product-list" });
  });

  it("returns not-found for unknown paths", () => {
    expect(resolvePath(seg("/nothing/here")).kind).toBe("not-found");
  });

  it("builds every sidebar page (catalog-only pages may stay pending)", () => {
    const ownRoutes = new Set(["/", "/select-office"]);
    const missing = catalog
      .filter((e) => e.route && !e.reportSlug && (e as { inSidebar?: boolean }).inSidebar !== false)
      .map((e) => e.route as string)
      .filter((route) => !ownRoutes.has(route) && resolvePath(seg(route)).kind === "pending");
    expect(missing).toEqual([]);
  });
});

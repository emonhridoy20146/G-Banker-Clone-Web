import { Suspense } from "react";
import { PageResolver } from "@/components/PageResolver";

/** Every signed-in page except the dashboard is resolved from the page registry (src/config). */
export default function CatchAllPage() {
  return (
    <Suspense fallback={<p className="spinner-note">Loading…</p>}>
      <PageResolver />
    </Suspense>
  );
}

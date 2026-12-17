"use client";

import { useEffect } from "react";
import type { FormExtraProps } from "@/config/types";
import type { Row } from "@/lib/util";

/** Keeps the permanent address equal to the present one while "Same As Above" is ticked. */
export function SameAsAbove({ values, onChange }: FormExtraProps) {
  const same = values.sameAsPresent === true;
  const present = JSON.stringify(values.presentAddress ?? {});
  const permanent = JSON.stringify(values.permanentAddress ?? {});
  useEffect(() => {
    if (same && present !== permanent) onChange({ ...values, permanentAddress: JSON.parse(present) as Row });
  }, [same, present, permanent, values, onChange]);
  return null;
}

function Picture({ url, label, kind }: { url: unknown; label: string; kind: "photo" | "signature" }) {
  return (
    <figure style={{ margin: "0 0 16px", textAlign: "center" }}>
      {typeof url === "string" && url ? (
        // eslint-disable-next-line @next/next/no-img-element -- member image served by the API
        <img src={url} alt={label} style={{ maxWidth: 160, maxHeight: 160, border: "1px solid #ddd" }} />
      ) : (
        <div
          aria-label={`No ${label.toLowerCase()}`}
          style={{ width: 140, height: 140, margin: "0 auto", display: "grid", placeItems: "center", background: "#f5f5f5", border: "1px solid #ddd", color: "#999" }}
        >
          {kind === "photo" ? "Photo" : "Signature"}
        </div>
      )}
      <figcaption className="text-muted" style={{ fontSize: 11, marginTop: 4 }}>
        {label}
      </figcaption>
    </figure>
  );
}

/**
 * Photo and signature of the chosen member, shown beside transaction forms. The member field copies
 * `photoUrl` / `signatureUrl` from the search result into `memberPhotoUrl` / `memberSignatureUrl`.
 */
export function MemberImagesAside({ values, record }: FormExtraProps) {
  const member = (record?.member ?? {}) as Row;
  const photo = values.memberPhotoUrl ?? member.photoUrl;
  const signature = values.memberSignatureUrl ?? member.signatureUrl;
  return (
    <aside style={{ display: "flex", gap: 16, justifyContent: "center", alignItems: "flex-start" }}>
      <Picture url={photo} label="Member Image" kind="photo" />
      <Picture url={signature} label="Signature" kind="signature" />
    </aside>
  );
}

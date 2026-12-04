import type { components } from "@student-union/api-client";

interface EvidencePreview {
  id: string;
  file: File;
  preview: string;
}

export type EvidenceItem = EvidencePreview &
  (
    | { status: "uploading" }
    | { status: "failed"; error: unknown }
    | { status: "ready"; claim: components["schemas"]["ReviewEvidenceClaim"] }
  );

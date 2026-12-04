import type { components } from "@student-union/api-client";
import { Badge } from "@student-union/ui";
import { Pin, ShieldCheck } from "lucide-react";
import type { ReactElement } from "react";

type ReportBadgesProps = Pick<
  components["schemas"]["PublicReportSummary"],
  "pinned" | "verifiedEvidence"
>;

export function ReportBadges({ pinned, verifiedEvidence }: ReportBadgesProps): ReactElement | null {
  if (!pinned && !verifiedEvidence) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {pinned && (
        <Badge variant="secondary" className="bg-warning/15 text-warning">
          <Pin className="size-3" />
          置顶
        </Badge>
      )}
      {verifiedEvidence && (
        <Badge variant="secondary" className="bg-success/10 text-success">
          <ShieldCheck className="size-3" />
          凭证已核验
        </Badge>
      )}
    </div>
  );
}

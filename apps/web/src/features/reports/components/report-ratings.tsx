import type { components } from "@student-union/api-client";
import type { ReactElement } from "react";

type Ratings = Pick<
  components["schemas"]["PublicReportSummary"],
  "recommendationRating" | "valueRating"
>;

export function ReportRatings({ recommendationRating, valueRating }: Ratings): ReactElement {
  return (
    <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
      <div className="flex items-baseline gap-1.5">
        <dt className="text-muted-foreground">推荐度</dt>
        <dd className="font-semibold tabular-nums">{recommendationRating} 分</dd>
      </div>
      <div className="flex items-baseline gap-1.5">
        <dt className="text-muted-foreground">性价比</dt>
        <dd className="font-semibold tabular-nums">{valueRating} 分</dd>
      </div>
    </dl>
  );
}

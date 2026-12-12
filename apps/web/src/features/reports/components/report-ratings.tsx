import type { components } from "@student-union/api-client";
import { Gem, Star } from "lucide-react";
import type { ReactElement } from "react";

type Ratings = Pick<
  components["schemas"]["PublicReportSummary"],
  "recommendationRating" | "valueRating"
> & { detailed?: boolean };

export function ReportRatings({
  recommendationRating,
  valueRating,
  detailed = false,
}: Ratings): ReactElement {
  const scores = [
    { label: "推荐度", value: recommendationRating, icon: Star, color: "text-primary" },
    { label: "性价比", value: valueRating, icon: Gem, color: "text-warning" },
  ];
  return (
    <dl
      className={
        detailed
          ? "grid grid-cols-2 divide-x divide-border/70 rounded-2xl bg-surface-subtle py-4"
          : "flex flex-wrap gap-x-5 gap-y-2"
      }
    >
      {scores.map(({ label, value, icon: Icon, color }) => (
        <div
          key={label}
          className={`flex flex-wrap items-center gap-1.5 ${detailed ? "justify-center px-2" : ""}`}
        >
          <dt className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Icon size={detailed ? 18 : 15} className={color} aria-hidden />
            {label}
          </dt>
          <dd className={`font-semibold tabular-nums ${detailed ? "text-xl" : "text-sm"}`}>
            {value} <span className="text-xs font-medium">分</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

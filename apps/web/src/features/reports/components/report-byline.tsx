import type { components } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import type { ReactElement } from "react";
import { PublicAvatar } from "../../../lib/public-avatar";

type Byline = Pick<
  components["schemas"]["PublicReportSummary"],
  "anonymous" | "author" | "publishedAt"
>;

export function ReportByline({
  report,
  compact = false,
}: {
  report: Byline;
  compact?: boolean;
}): ReactElement {
  // 匿名标志优先于可能残留的署名投影，连头像请求也不发起。
  const author = !report.anonymous && report.author?.displayName?.trim() ? report.author : null;
  return (
    <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
      {author && <PublicAvatar src={author.avatarUrl} size={compact ? "size-6" : "size-10"} />}
      <div className={compact ? "flex min-w-0 flex-wrap items-center gap-2" : "grid min-w-0 gap-1"}>
        {author && (
          <span className={`truncate font-medium text-foreground ${compact ? "" : "text-sm"}`}>
            {!compact && "作者 · "}
            {author.displayName}
          </span>
        )}
        {report.anonymous && <span>匿名发布</span>}
        {report.publishedAt && (
          <time className="tabular-nums" dateTime={report.publishedAt}>
            {!compact && "发布于 "}
            {formatLocal(
              report.publishedAt,
              undefined,
              compact ? "yyyy-MM-dd" : "yyyy-MM-dd HH:mm",
            )}
          </time>
        )}
      </div>
    </div>
  );
}

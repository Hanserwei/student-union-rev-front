import type { components } from "@student-union/api-client";
import { formatUtc } from "@student-union/domain";

export function rankingDate(statDate: string | undefined, pattern = "yyyy-MM-dd"): string {
  // statDate 是服务端结算的 UTC 自然日；构造 UTC 零点避免西负时区把榜单标签移到前一天。
  return statDate ? formatUtc(`${statDate}T00:00:00Z`, pattern) : "日期待更新";
}

export function settlement(day: components["schemas"]["DailyRankingView"]): {
  label: string;
  className: string;
} {
  if (day.settlementStatus === "UNSETTLED")
    return { label: "待结算", className: "bg-warning-soft text-warning-soft-foreground" };
  if (day.settlementStatus === "SETTLED" && day.rankPosition != null) {
    return {
      label: `第 ${day.rankPosition} 名 · +${day.rewardPoints} 分`,
      className: "bg-success-soft text-success-soft-foreground",
    };
  }
  return {
    label: day.settlementStatus === "SETTLED" ? "已结算 · 未上榜" : "结算状态待更新",
    className: "bg-muted text-muted-foreground",
  };
}

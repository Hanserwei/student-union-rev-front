import { Link } from "@tanstack/react-router";
import {
  Award,
  BookText,
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  Gavel,
  History,
  ListOrdered,
  ReceiptText,
  ShieldCheck,
  Star,
  UserRoundPlus,
} from "lucide-react";
import type { ReactElement } from "react";

const tones = {
  rose: "bg-primary-soft text-primary-soft-foreground",
  gold: "bg-warning-soft text-warning-soft-foreground",
  jade: "bg-success-soft text-success-soft-foreground",
  clay: "bg-destructive-soft text-destructive-soft-foreground",
};

const groups = [
  {
    label: "我的服务",
    entries: [
      { to: "/me/favorites", label: "我的收藏", icon: Star, tone: "rose" },
      { to: "/me/reports", label: "我的报告", icon: BookText, tone: "jade" },
      { to: "/me/invites", label: "我的邀请", icon: UserRoundPlus, tone: "gold" },
      { to: "/me/security", label: "账号安全", icon: ShieldCheck, tone: "jade" },
    ],
  },
  {
    label: "积分与成长",
    entries: [
      { to: "/me/points", label: "积分明细", icon: ReceiptText, tone: "clay" },
      { to: "/me/badges", label: "徽章殿堂", icon: Award, tone: "gold" },
      { to: "/me/tasks", label: "任务中心", icon: ClipboardCheck, tone: "jade" },
      { to: "/me/activities", label: "限时活动", icon: CalendarDays, tone: "rose" },
      { to: "/me/ranking", label: "发言排行", icon: ListOrdered, tone: "gold" },
    ],
  },
  {
    label: "竞拍",
    entries: [
      { to: "/auctions", label: "积分竞拍", icon: Gavel, tone: "rose" },
      { to: "/me/auctions", label: "我的参拍", icon: History, tone: "clay" },
    ],
  },
] as const;

export function MemberServices({ favoriteCount }: { favoriteCount: number }): ReactElement {
  return (
    <>
      {groups.map(({ label, entries }) => (
        <section key={label} className="grid min-w-0 gap-2">
          <h2 className="px-2 text-sm font-semibold text-muted-foreground">{label}</h2>
          <nav aria-label={label} className="overflow-hidden rounded-2xl bg-surface-subtle">
            {entries.map(({ to, label: name, icon: Icon, tone }) => (
              <Link
                key={to}
                to={to}
                aria-label={
                  to === "/me/favorites" ? `${name}，共 ${favoriteCount} 份档案` : undefined
                }
                className="group flex items-center gap-3 px-4 hover:bg-muted focus-visible:-outline-offset-2 active:bg-accent motion-safe:transition-colors"
              >
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-full ${tones[tone]}`}
                >
                  <Icon aria-hidden className="size-[17px]" />
                </span>
                <span className="flex min-h-14 min-w-0 flex-1 items-center gap-2 border-b border-border/75 text-[15px] font-medium group-last:border-0">
                  <span className="flex-1">{name}</span>
                  {to === "/me/favorites" && (
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {favoriteCount}
                    </span>
                  )}
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </span>
              </Link>
            ))}
          </nav>
        </section>
      ))}
    </>
  );
}

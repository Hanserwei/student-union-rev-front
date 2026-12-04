import { Link } from "@tanstack/react-router";
import {
  Award,
  Bookmark,
  BookText,
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  Gavel,
  History,
  Link as LinkIcon,
  ListOrdered,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";
import type { ReactElement, ReactNode } from "react";

const groups = [
  {
    label: "积分与资产",
    entries: [
      { to: "/me/points", label: "积分明细", icon: ReceiptText },
      { to: "/me/badges", label: "徽章殿堂", icon: Award },
    ],
  },
  {
    label: "激励与竞拍",
    entries: [
      { to: "/me/tasks", label: "任务中心", icon: ClipboardCheck },
      { to: "/me/activities", label: "限时活动", icon: CalendarDays },
      { to: "/me/ranking", label: "发言排行", icon: ListOrdered },
      { to: "/auctions", label: "积分竞拍", icon: Gavel },
      { to: "/me/auctions", label: "我的参拍", icon: History },
    ],
  },
  {
    label: "我的内容与安全",
    entries: [
      { to: "/me/favorites", label: "我的收藏", icon: Bookmark },
      { to: "/me/reports", label: "我的报告", icon: BookText },
      { to: "/me/invites", label: "我的邀请", icon: LinkIcon },
      { to: "/me/security", label: "账号安全", icon: ShieldCheck },
    ],
  },
] as const;

export function MemberServices({
  favoriteCount,
  children,
}: {
  favoriteCount: number;
  children: ReactNode;
}): ReactElement {
  return (
    <>
      {groups.map(({ label, entries }) => (
        <section key={label} className="grid min-w-0 gap-2">
          <h2 className="text-base font-semibold">{label}</h2>
          {label === "积分与资产" && children}
          <nav aria-label={label} className="grid grid-cols-2 gap-2">
            {entries.map(({ to, label: name, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex min-h-12 min-w-0 items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium active:bg-accent"
              >
                <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
                {name}
                {to === "/me/favorites" ? (
                  <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                    {favoriteCount}
                  </span>
                ) : (
                  <ChevronRight
                    aria-hidden="true"
                    className="ml-auto size-3.5 shrink-0 text-muted-foreground"
                  />
                )}
              </Link>
            ))}
          </nav>
        </section>
      ))}
    </>
  );
}

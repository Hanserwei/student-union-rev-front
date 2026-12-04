import { roleLabels } from "@student-union/domain";
import { Badge, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Bookmark, BookText, Link as LinkIcon, ShieldCheck } from "lucide-react";
import type { ReactElement } from "react";
import { CoverImage } from "../../../lib/cover-image";
import { QueryError } from "../../../lib/query-error";
import { meQueryOptions } from "../api/session";

const entries = [
  { to: "/me/favorites", label: "我的收藏", icon: Bookmark },
  { to: "/me/reports", label: "我的报告", icon: BookText },
  { to: "/me/invites", label: "我的邀请", icon: LinkIcon },
  { to: "/me/security", label: "账号安全", icon: ShieldCheck },
] as const;
export function AccountPanel(): ReactElement {
  const me = useQuery(meQueryOptions());
  if (me.isPending) return <Skeleton aria-label="正在加载账号" className="h-28 rounded-xl" />;
  if (me.isError) return <QueryError error={me.error} retry={() => void me.refetch()} />;
  const account = me.data;
  if (!account)
    return (
      <section className="grid gap-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-semibold">会员账号</h2>
        <p className="text-sm text-muted-foreground">登录后可管理收藏、查看邀请和投稿记录。</p>
        <div className="flex gap-2">
          <Link
            to="/login"
            className="inline-flex min-h-11 min-w-20 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground active:scale-[0.98]"
          >
            登录
          </Link>
          <Link
            to="/register"
            className="inline-flex min-h-11 min-w-20 items-center justify-center rounded-lg border border-border px-4 text-sm active:bg-accent"
          >
            注册
          </Link>
        </div>
      </section>
    );
  return (
    <section
      className="grid gap-4 rounded-xl border border-border bg-card p-4"
      aria-label="会员中心"
    >
      <div className="flex min-w-0 items-center gap-3">
        <CoverImage src={account.avatarUrl} className="size-14 rounded-full" />
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold">
            {account.displayName || account.username || "会员账号"}
          </h2>
          {account.username && account.username !== account.displayName && (
            <p className="truncate text-sm text-muted-foreground">@{account.username}</p>
          )}
          <div className="mt-1 flex flex-wrap gap-1">
            {account.roles?.map((role) => (
              <Badge key={role} variant="secondary">
                {roleLabels[role]}
              </Badge>
            ))}
            <Badge variant="outline">
              Telegram {account.telegram?.bound ? "已绑定" : "未绑定"}
            </Badge>
          </div>
        </div>
      </div>
      <nav aria-label="账号服务" className="grid grid-cols-2 gap-2">
        {entries.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex min-h-12 min-w-0 items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm font-medium active:bg-accent"
          >
            <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            <span>{label}</span>
            {to === "/me/favorites" ? (
              <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                {account.favoriteCount}
              </span>
            ) : (
              <ArrowUpRight
                aria-hidden="true"
                className="ml-auto size-3 shrink-0 text-muted-foreground"
              />
            )}
          </Link>
        ))}
      </nav>
    </section>
  );
}

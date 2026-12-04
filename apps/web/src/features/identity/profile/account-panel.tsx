import { roleLabels } from "@student-union/domain";
import { Badge, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { PublicAvatar } from "../../../lib/public-avatar";
import { QueryError } from "../../../lib/query-error";
import { meQueryOptions } from "../api/session";
import { MemberServices } from "./member-services";

export function AccountPanel({ children }: { children: ReactNode }): ReactElement {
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
    <section className="grid min-w-0 gap-4" aria-label="会员中心">
      <div className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-4">
        <PublicAvatar src={account.avatarUrl} size="size-14" />
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold">{account.displayName || "会员账号"}</h2>
          {account.username && (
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
        <Link
          to="/me/profile"
          className="ml-auto inline-flex min-h-11 shrink-0 items-center rounded-lg px-2 text-sm font-medium text-primary hover:bg-accent"
        >
          编辑资料
        </Link>
      </div>
      <MemberServices favoriteCount={account.favoriteCount}>{children}</MemberServices>
    </section>
  );
}

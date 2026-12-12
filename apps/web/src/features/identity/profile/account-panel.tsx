import { roleLabels } from "@student-union/domain";
import { Badge, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { PencilLine, Send, ShieldCheck } from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { PublicAvatar } from "../../../lib/public-avatar";
import { QueryError } from "../../../lib/query-error";
import { meQueryOptions } from "../api/session";
import { CardEngraving } from "./card-engraving";
import { MemberServices } from "./member-services";
import { WelcomeCard } from "./welcome-card";

export function AccountPanel({ children }: { children: ReactNode }): ReactElement {
  const me = useQuery(meQueryOptions());
  if (me.isPending) return <Skeleton aria-label="正在加载账号" className="h-64 rounded-2xl" />;
  if (me.isError) return <QueryError error={me.error} retry={() => void me.refetch()} />;
  const account = me.data;
  if (!account) return <WelcomeCard />;
  return (
    <section className="grid min-w-0 gap-5" aria-label="会员中心">
      <div className="relative isolate grid min-w-0 gap-5 overflow-hidden rounded-2xl bg-linear-to-br from-secondary-foreground via-foreground to-media-scrim p-5 text-media-scrim-foreground shadow-card ring-1 ring-inset ring-media-scrim-foreground/15 sm:p-6 dark:from-secondary dark:via-surface-subtle dark:to-media-scrim">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[repeating-linear-gradient(114deg,transparent_0_2px,var(--media-scrim-foreground)_3px)] opacity-[0.025] dark:opacity-[0.045]"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 text-warning-soft opacity-30 dark:text-warning-soft-foreground dark:opacity-20"
        >
          <CardEngraving />
        </div>
        <div className="grid min-w-0 gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <PublicAvatar
              src={account.avatarUrl}
              size="size-13 ring-2 ring-warning-soft/50 dark:ring-warning-soft-foreground/45 [&>svg]:size-6"
            />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-lg font-semibold">
                {account.displayName || "会员账号"}
              </h2>
              {account.username && (
                <p className="truncate text-sm text-media-scrim-foreground/80">
                  @{account.username}
                </p>
              )}
            </div>
            <Link
              to="/me/profile"
              className="-mr-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-2 text-xs font-medium hover:bg-media-scrim-foreground/10 focus-visible:outline-current active:bg-media-scrim-foreground/15"
            >
              <PencilLine aria-hidden size={14} />
              编辑资料
            </Link>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {account.roles?.map((role) => (
              <Badge
                key={role}
                className="bg-warning-soft/15 text-warning-soft dark:bg-warning-soft-foreground/10 dark:text-warning-soft-foreground"
              >
                <ShieldCheck size={13} aria-hidden />
                {roleLabels[role]}
              </Badge>
            ))}
            <Badge className="bg-media-scrim-foreground/10 text-media-scrim-foreground">
              <Send size={12} aria-hidden />
              Telegram {account.telegram?.bound ? "已绑定" : "未绑定"}
            </Badge>
          </div>
        </div>
        {children}
      </div>
      <MemberServices favoriteCount={account.favoriteCount} />
    </section>
  );
}

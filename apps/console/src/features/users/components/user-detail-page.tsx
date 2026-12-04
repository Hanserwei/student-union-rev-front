import { formatLocal, roleLabels } from "@student-union/domain";
import { Badge, Button, Card, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { userDetailOptions } from "../api/queries";
import { statusLabels } from "../schemas/search";
import { GovernancePanel } from "./governance-panel";

const route = getRouteApi("/admin/users/$userId");
export function UserDetailPage(): ReactElement {
  const { userId } = route.useParams(),
    { session } = route.useRouteContext();
  const detail = useQuery(userDetailOptions(userId));
  const user = detail.data;
  const self = session.userId?.toLowerCase() === userId.toLowerCase();
  const telegram = user?.telegram;
  const linkStyle = "min-h-11 content-center text-primary underline underline-offset-2 md:min-h-8";
  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight">会员治理详情</h1>
        <div className="flex items-center gap-3">
          <Link className={linkStyle} to="/admin/incentives/accounts/$userId" params={{ userId }}>
            查看双账本与人工调账
          </Link>
          <Link className={linkStyle} to="/admin/users">
            会员列表
          </Link>
          <Button
            variant="outline"
            disabled={detail.isFetching}
            onClick={() => void detail.refetch()}
          >
            刷新账号详情
          </Button>
        </div>
      </header>
      {detail.isPending ? (
        <Skeleton className="h-52" />
      ) : detail.isError ? (
        <ProblemNotice error={detail.error} onRetry={() => void detail.refetch()} />
      ) : (
        user && (
          <>
            <Card className="grid gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="break-all text-lg font-semibold">
                  {user.displayName ?? user.username ?? userId}
                </h2>
                {self && <Badge>当前登录账号</Badge>}
                <Badge>{user.status ? statusLabels[user.status] : "未知状态"}</Badge>
              </div>
              <dl className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
                {Object.entries({
                  用户名: user.username,
                  "会员 ID": user.userId ?? userId,
                  邀请码: user.inviteCode,
                  资料版本: user.version,
                  注册时间: user.createdAt && formatLocal(user.createdAt),
                  资料更新时间: user.modifiedAt && formatLocal(user.modifiedAt),
                  角色: user.roles?.map((r) => roleLabels[r]).join("、") || "未分配",
                  动态分城: user.grantedReviewCities?.join("、") || "未分配",
                  活跃会话数: user.activeSessionCount,
                  收藏数: user.favoriteCount,
                  有效邀请数: user.qualifiedReferralCount,
                  "Telegram 绑定": telegram?.bound ? "已绑定" : "未绑定",
                  ...(telegram?.bound
                    ? {
                        "Telegram ID": telegram.externalUserId,
                        "Telegram 用户名": telegram.username,
                        "Telegram 昵称": telegram.displayName,
                        绑定验证时间: telegram.verifiedAt && formatLocal(telegram.verifiedAt),
                      }
                    : {}),
                }).map(
                  ([label, value]) =>
                    value != null && (
                      <div key={label}>
                        <dt className="text-xs text-muted-foreground">{label}</dt>
                        <dd className="break-all">{value}</dd>
                      </div>
                    ),
                )}
              </dl>
              <nav aria-label="会员审计记录" className="flex flex-wrap gap-3 border-t pt-2 text-sm">
                <Link className={linkStyle} to="/admin/audit-logs" search={{ targetId: userId }}>
                  作为目标的审计
                </Link>
                <Link className={linkStyle} to="/admin/audit-logs" search={{ actorUserId: userId }}>
                  作为操作者的审计
                </Link>
              </nav>
            </Card>
            <GovernancePanel
              key={userId}
              userId={userId}
              user={user}
              self={self}
              refreshing={detail.isFetching}
              onRefresh={async () => {
                await detail.refetch();
              }}
            />
          </>
        )
      )}
    </section>
  );
}

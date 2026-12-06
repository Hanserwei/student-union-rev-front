import { ReloadOutlined } from "@ant-design/icons";
import { formatLocal, roleLabels } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import {
  Button,
  Card,
  Descriptions,
  type DescriptionsProps,
  Skeleton,
  Space,
  Tag,
  Typography,
} from "antd";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { userDetailOptions } from "../api/queries";
import { statusLabels } from "../schemas/search";
import { GovernancePanel } from "./governance-panel";

const route = getRouteApi("/admin/users/$userId");
const linkClass = "text-sm text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]";

export function UserDetailPage(): ReactElement {
  const { userId } = route.useParams();
  const { session } = route.useRouteContext();
  const detail = useQuery(userDetailOptions(userId));
  const user = detail.data;
  const self = session.userId?.toLowerCase() === userId.toLowerCase();
  const telegram = user?.telegram;

  const entries: ReadonlyArray<readonly [string, string | number | null | undefined, boolean?]> =
    user
      ? [
          ["用户名", user.username],
          ["会员 ID", user.userId ?? userId, true],
          ["邀请码", user.inviteCode, true],
          ["注册时间", user.createdAt ? formatLocal(user.createdAt) : undefined],
          ["资料更新时间", user.modifiedAt ? formatLocal(user.modifiedAt) : undefined],
          ["角色", user.roles?.map((r) => roleLabels[r]).join("、") || "未分配"],
          ["动态分城", user.grantedReviewCities?.join("、") || "未分配"],
          ["活跃会话数", user.activeSessionCount],
          ["收藏数", user.favoriteCount],
          ["有效邀请数", user.qualifiedReferralCount],
          ["Telegram 绑定", telegram?.bound ? "已绑定" : "未绑定"],
          ...(telegram?.bound
            ? ([
                ["Telegram ID", telegram.externalUserId, true],
                ["Telegram 用户名", telegram.username],
                ["Telegram 昵称", telegram.displayName],
                [
                  "绑定验证时间",
                  telegram.verifiedAt ? formatLocal(telegram.verifiedAt) : undefined,
                ],
              ] as const)
            : []),
        ]
      : [];

  const items: NonNullable<DescriptionsProps["items"]> = entries.flatMap(([label, value, mono]) =>
    value != null
      ? [
          {
            key: label,
            label,
            children: (
              <span className={`break-all ${mono ? "font-mono text-xs" : ""}`.trim()}>{value}</span>
            ),
          },
        ]
      : [],
  );

  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header
        data-tour="user-detail-header"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <Typography.Title level={3} className="m-0!">
          会员治理详情
        </Typography.Title>
        <Space size="middle" wrap>
          <Link className={linkClass} to="/admin/incentives/accounts/$userId" params={{ userId }}>
            查看双账本与人工调账
          </Link>
          <Link className={linkClass} to="/admin/users">
            会员列表
          </Link>
          <Button
            autoInsertSpace={false}
            icon={<ReloadOutlined aria-hidden="true" />}
            disabled={detail.isFetching}
            onClick={() => void detail.refetch()}
          >
            刷新账号详情
          </Button>
        </Space>
      </header>
      {detail.isPending ? (
        <Card size="small">
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      ) : detail.isError ? (
        <ProblemNotice error={detail.error} onRetry={() => void detail.refetch()} />
      ) : (
        user && (
          <>
            <Card
              size="small"
              title={
                <Space size="small" wrap>
                  <Typography.Title level={4} className="m-0! break-all">
                    {user.displayName ?? user.username ?? userId}
                  </Typography.Title>
                  {self && (
                    <Tag variant="filled" color="processing" className="m-0!">
                      当前登录账号
                    </Tag>
                  )}
                  <Tag
                    variant="filled"
                    color={
                      user.status === "ACTIVE"
                        ? "success"
                        : user.status === "SUSPENDED"
                          ? "error"
                          : "default"
                    }
                    className="m-0!"
                  >
                    {user.status ? statusLabels[user.status] : "未知状态"}
                  </Tag>
                </Space>
              }
            >
              <div className="grid gap-4">
                <Descriptions
                  bordered
                  size="small"
                  column={{ xs: 1, sm: 2, xl: 4 }}
                  items={items}
                />
                <nav
                  aria-label="会员审计记录"
                  className="border-t border-[var(--ant-color-border-secondary)] pt-3"
                >
                  <Space size="middle" wrap>
                    <Link
                      className={linkClass}
                      to="/admin/audit-logs"
                      search={{ targetId: userId }}
                    >
                      作为目标的审计
                    </Link>
                    <Link
                      className={linkClass}
                      to="/admin/audit-logs"
                      search={{ actorUserId: userId }}
                    >
                      作为操作者的审计
                    </Link>
                  </Space>
                </nav>
              </div>
            </Card>
            <div data-tour="user-governance-panel">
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
            </div>
          </>
        )
      )}
    </section>
  );
}

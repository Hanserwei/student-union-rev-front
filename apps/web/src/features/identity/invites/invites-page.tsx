import { createWebClient } from "@student-union/api-client";
import { Button, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { currentCityCode } from "../../../lib/city";
import { Pagination } from "../../../lib/pagination";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { memberKey, meQueryOptions } from "../api/session";
import { InviteRecords } from "./invite-records";
import { InviteSharing } from "./invite-sharing";

const route = getRouteApi("/me_/invites");

export function InvitesPage(): ReactElement {
  const { page, size } = route.useSearch();
  const navigate = route.useNavigate();
  const session = useQuery(meQueryOptions());
  const enabled = !!session.data;
  const id = memberKey(session.data);
  const invites = useQuery({
    queryKey: ["me", id, "invites", page, size],
    enabled,
    queryFn: async ({ signal }) => {
      const { data } = await createWebClient({ getCityCode: currentCityCode }).fetch.GET(
        "/api/v1/me/invites",
        { params: { query: { page, size } }, signal, cache: "no-store" },
      );
      if (!data) throw new Error("未收到邀请记录。");
      return data;
    },
  });
  const rewards = useQuery({
    queryKey: ["me", id, "referral-rewards"],
    enabled,
    queryFn: async ({ signal }) => {
      const { data } = await createWebClient({ getCityCode: currentCityCode }).fetch.GET(
        "/api/v1/me/incentives/referral-rewards",
        { signal, cache: "no-store" },
      );
      if (!data) throw new Error("未收到邀请积分。");
      return data;
    },
  });
  if (session.isError)
    return <QueryError error={session.error} retry={() => void session.refetch()} />;
  if (session.data === null)
    return (
      <BrowseEmpty title="登录后可查看邀请记录">
        <Link
          to="/login"
          search={{ redirect: `/me/invites?page=${page}&size=${size}` }}
          className="inline-flex min-h-11 items-center px-3 text-sm text-primary"
        >
          前往登录
        </Link>
      </BrowseEmpty>
    );
  if (invites.isError)
    return <QueryError error={invites.error} retry={() => void invites.refetch()} />;
  if (invites.isPending) return <ReaderSkeleton />;
  const { qualifiedCount, pendingCount, records } = invites.data;
  const inviteCode = invites.data.inviteCode || session.data?.inviteCode;
  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <h1 className="sr-only">我的邀请</h1>
      <div className="grid min-w-0 gap-4 rounded-2xl bg-linear-to-br from-primary-soft to-surface-subtle p-4">
        {inviteCode && <InviteSharing inviteCode={inviteCode} />}
        <dl className="grid grid-cols-3 divide-x divide-border text-center">
          {(
            [
              ["已生效人数", qualifiedCount],
              ["待绑定人数", pendingCount],
              ["已入账积分", rewards.data?.earnedPoints],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="flex min-w-0 flex-col px-1">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-auto pt-1 text-xl font-semibold tabular-nums wrap-anywhere">
                {value ??
                  (rewards.isPending ? (
                    <Skeleton aria-label="加载邀请积分" className="mx-auto mt-1 h-5 w-8" />
                  ) : (
                    "—"
                  ))}
              </dd>
            </div>
          ))}
        </dl>
        {rewards.isError && (
          <QueryError error={rewards.error} retry={() => void rewards.refetch()} />
        )}
      </div>
      <section aria-label="邀请记录" className="space-y-3">
        <h2 className="text-base font-semibold">邀请记录</h2>
        {records?.items?.length ? (
          <InviteRecords items={records.items} />
        ) : (
          <BrowseEmpty title="这一页还没有邀请记录">
            {page > 0 ? (
              <Button
                variant="outline"
                onClick={() => void navigate({ search: { page: 0, size } })}
              >
                返回第一页
              </Button>
            ) : inviteCode ? (
              <p className="text-sm text-muted-foreground">复制上方注册链接，邀请好友加入。</p>
            ) : (
              <Link
                to="/me"
                className="inline-flex min-h-11 items-center px-3 text-sm text-primary"
              >
                返回会员中心
              </Link>
            )}
          </BrowseEmpty>
        )}
        <Pagination
          page={page}
          size={size}
          total={records?.totalElements ?? 0}
          onPage={(next) => void navigate({ search: { page: next, size } })}
        />
      </section>
    </div>
  );
}

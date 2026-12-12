import { createWebClient, isUnauthorizedError } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { Badge } from "@student-union/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { useCityCode } from "../../../lib/city";
import { PublicAvatar } from "../../../lib/public-avatar";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { changeSession, memberKey, meQueryOptions } from "../api/session";
import { ActionError } from "../auth/action-error";
import { TelegramWidget } from "../auth/telegram-widget";
import { PasswordForm } from "./password-form";

export function SecurityPage(): ReactElement {
  const queryClient = useQueryClient();
  const me = useQuery(meQueryOptions());
  const navigate = useNavigate();
  const city = useCityCode();
  const [error, setError] = useState<unknown>();
  const [accountChanged, setAccountChanged] = useState(false);
  async function expired(): Promise<void> {
    await changeSession(queryClient, "guest");
    await navigate({ to: "/login", search: { redirect: "/me/security" }, replace: true });
  }
  if (me.isPending) return <ReaderSkeleton />;
  if (me.isError) return <QueryError error={me.error} retry={() => void me.refetch()} />;
  if (!me.data)
    return (
      <Link
        to="/login"
        search={{ redirect: "/me/security" }}
        className="inline-flex min-h-11 items-center text-primary"
      >
        登录后管理账号安全
      </Link>
    );
  const telegram = me.data.telegram;
  return (
    <div className="mx-auto grid max-w-md grid-cols-1 gap-5 sm:py-5">
      <h1 className="sr-only">账号安全</h1>
      <section className="grid min-w-0 gap-3 rounded-2xl bg-surface-subtle p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">Telegram 绑定</h2>
          <Badge variant={telegram?.bound ? "success" : "warning"}>
            {telegram?.bound ? "已绑定" : "未绑定"}
          </Badge>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {telegram?.bound
            ? "当前账号已绑定以下 Telegram 身份。"
            : "当前账号尚未绑定 Telegram，绑定后可参与邀请生效、发言排行与积分竞拍。"}
        </p>
        {telegram?.bound ? (
          <div className="flex min-w-0 items-center gap-3">
            <PublicAvatar src={telegram.avatarUrl} size="size-11" />
            <div className="min-w-0">
              <p className="truncate">{telegram.displayName || "已绑定 Telegram"}</p>
              {telegram.username && (
                <p className="truncate text-sm leading-relaxed text-muted-foreground">
                  @{telegram.username}
                </p>
              )}
              {telegram.verifiedAt && (
                <p className="text-xs text-muted-foreground tabular-nums">
                  绑定于 {formatLocal(telegram.verifiedAt)}
                </p>
              )}
            </div>
          </div>
        ) : (
          <TelegramWidget
            key={memberKey(me.data)}
            binding
            onSigned={async (body, isCurrent) => {
              setAccountChanged(false);
              setError(undefined);
              try {
                // 弹窗可能跨越其他标签页的账号切换，写入前再次向服务端核对会员。
                const current = await queryClient.fetchQuery({ ...meQueryOptions(), staleTime: 0 });
                if (!current) {
                  if (isCurrent()) await expired();
                  return;
                }
                if (!current.userId || current.userId !== me.data?.userId) {
                  setAccountChanged(true);
                  return;
                }
                if (!isCurrent() || current.telegram?.bound) return;
                await createWebClient({ getCityCode: () => city }).fetch.POST(
                  "/api/v1/me/telegram/bind",
                  { body },
                );
                await queryClient.invalidateQueries({ queryKey: ["me"] });
              } catch (failure) {
                if (!isCurrent()) return;
                if (isUnauthorizedError(failure)) await expired();
                else setError(failure);
              }
            }}
          />
        )}
        {accountChanged && (
          <p role="status" className="text-sm leading-relaxed text-muted-foreground">
            当前登录账号已切换，请核对后重新授权。
          </p>
        )}
        <ActionError error={error} />
      </section>
      <PasswordForm onExpired={expired} />
    </div>
  );
}

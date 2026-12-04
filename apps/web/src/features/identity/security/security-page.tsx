import { createWebClient, isUnauthorizedError } from "@student-union/api-client";
import { formatLocal } from "@student-union/domain";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { useCityCode } from "../../../lib/city";
import { CoverImage } from "../../../lib/cover-image";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { changeSession, meQueryOptions } from "../api/session";
import { ActionError } from "../auth/action-error";
import { TelegramWidget } from "../auth/telegram-widget";
import { PasswordForm } from "./password-form";

export function SecurityPage(): ReactElement {
  const queryClient = useQueryClient();
  const me = useQuery(meQueryOptions());
  const navigate = useNavigate();
  const city = useCityCode();
  const [error, setError] = useState<unknown>();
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
    <div className="mx-auto grid max-w-md gap-4">
      <h1 className="text-xl font-semibold tracking-tight">账号安全</h1>
      <PasswordForm onExpired={expired} />
      <section className="grid gap-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-semibold">Telegram 绑定</h2>
        {telegram?.bound ? (
          <div className="flex min-w-0 gap-3">
            <CoverImage src={telegram.avatarUrl} className="size-11 rounded-full" />
            <div className="min-w-0">
              <p className="truncate">{telegram.displayName || "已绑定 Telegram"}</p>
              {telegram.username && (
                <p className="truncate text-sm text-muted-foreground">@{telegram.username}</p>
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
            binding
            onSigned={async (body) => {
              setError(undefined);
              try {
                await createWebClient({ getCityCode: () => city }).fetch.POST(
                  "/api/v1/me/telegram/bind",
                  { body },
                );
                await queryClient.invalidateQueries({ queryKey: ["me"] });
              } catch (failure) {
                if (isUnauthorizedError(failure)) await expired();
                else setError(failure);
              }
            }}
          />
        )}
        <ActionError error={error} />
      </section>
    </div>
  );
}

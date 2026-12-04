import { ApiProblemError, createWebClient, isUnauthorizedError } from "@student-union/api-client";
import { useMutation, useMutationState, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { Star } from "lucide-react";
import type { ReactElement } from "react";
import { toast } from "sonner";
import { memberKey, meQueryOptions } from "../api/session";

interface FavoriteButtonProps {
  listingId: string;
  displayCode: string;
  city: string | undefined;
  owner: string | undefined;
  saved: boolean;
  ready: boolean;
}

export function FavoriteButton({
  listingId,
  displayCode,
  city,
  owner,
  saved,
  ready,
}: FavoriteButtonProps): ReactElement {
  const navigate = useNavigate();
  const href = useLocation({ select: (location) => location.href });
  const cache = useQueryClient();
  const session = meQueryOptions();
  const mutationKey = ["me", owner, "toggle-favorite", listingId];
  // 在途操作只覆盖自己的星标；另一张卡片并发失败或身份切换都不会回滚此卡片。
  const changes = useMutationState({
    filters: { mutationKey, exact: true, status: "pending" },
    select: (entry) => entry.state.variables === true,
  });
  const pending = changes.at(-1);
  const pressed = pending ?? saved;
  const update = useMutation({
    mutationKey,
    // 离线时即时失败，不将写请求留到重新联网后使用可能已更换的 Cookie 重放。
    networkMode: "always",
    mutationFn: async (next: boolean) => {
      if (!owner || memberKey(cache.getQueryData(session.queryKey)) !== owner)
        throw new Error("账号已变更");
      const client = createWebClient({ getCityCode: () => city }).fetch;
      const params = { path: { displayCode } };
      if (next) await client.PUT("/api/v1/me/favorites/{displayCode}", { params });
      else await client.DELETE("/api/v1/me/favorites/{displayCode}", { params });
    },
    onSuccess: async () => {
      if (memberKey(cache.getQueryData(session.queryKey)) !== owner) return;
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["me", owner, "favorites"] }),
        cache.invalidateQueries({ queryKey: session.queryKey, exact: true }),
      ]);
    },
    onError: (error) => {
      if (memberKey(cache.getQueryData(session.queryKey)) !== owner) return;
      if (isUnauthorizedError(error)) void cache.invalidateQueries({ queryKey: session.queryKey });
      const traceId =
        error instanceof ApiProblemError && error.status >= 500 ? error.traceId : undefined;
      toast.error(
        error instanceof ApiProblemError ? error.message : "收藏未能更新，请稍后重试。",
        traceId
          ? {
              description: traceId,
              action: {
                label: "复制排障编号",
                onClick: () =>
                  void navigator.clipboard
                    .writeText(traceId)
                    .catch(() => toast.error("复制失败，请手动复制排障编号。")),
              },
            }
          : undefined,
      );
    },
  });
  return (
    <button
      type="button"
      aria-label={`${pressed ? "取消收藏" : "收藏"} ${displayCode}`}
      aria-pressed={pressed}
      disabled={!ready || pending !== undefined}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (!owner) {
          toast.info("请先登录后再收藏档案");
          void navigate({ to: "/login", search: { redirect: href } });
        } else if (!cache.isMutating({ mutationKey, exact: true })) {
          update.mutate(!saved);
        }
      }}
      className="grid min-h-11 min-w-11 place-items-center rounded-full bg-background/90 text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.98] disabled:opacity-65"
    >
      <Star aria-hidden size={19} className={pressed ? "fill-primary text-primary" : undefined} />
    </button>
  );
}

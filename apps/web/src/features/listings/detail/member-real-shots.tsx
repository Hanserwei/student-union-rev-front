import { createWebClient, isUnauthorizedError } from "@student-union/api-client";
import { Button, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight, LockKeyhole, LockKeyholeOpen } from "lucide-react";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { galleryItems } from "../../../lib/media/gallery-items";
import { gallerySize, MediaGallery } from "../../../lib/media-gallery";
import { QueryError } from "../../../lib/query-error";
import { memberKey, meQueryOptions } from "../../identity";

interface MemberRealShotsProps {
  count: number;
  displayCode: string;
  city: string | undefined;
}

export function MemberRealShots({ count, displayCode, city }: MemberRealShotsProps): ReactElement {
  const session = useQuery(meQueryOptions());
  const owner = memberKey(session.data);
  const shots = useQuery({
    enabled: Boolean(owner),
    queryKey: ["me", owner, "real-shots", city ?? null, displayCode],
    queryFn: async ({ signal }) => {
      const { data } = await createWebClient({ getCityCode: () => city }).fetch.GET(
        "/api/v1/listings/{displayCode}/real-shots",
        {
          params: { path: { displayCode } },
          signal,
          cache: "no-store",
        },
      );
      if (!data) throw new Error("服务未返回会员实拍。");
      return data.toSorted((a, b) => a.sortOrder - b.sortOrder);
    },
  });
  if (session.isError)
    return <QueryError error={session.error} retry={() => void session.refetch()} />;
  if (shots.isError && !isUnauthorizedError(shots.error))
    return <QueryError error={shots.error} retry={() => void shots.refetch()} />;
  if (session.isPending || (owner && shots.isPending))
    return (
      <div role="status" aria-label="正在加载会员实拍">
        {owner ? (
          <div className="space-y-3 rounded-2xl bg-surface-subtle p-3">
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className={`${gallerySize} rounded-xl`} />
          </div>
        ) : (
          <Skeleton className="h-24 w-full rounded-2xl" />
        )}
      </div>
    );
  const title = `会员实拍 · 共 ${count} 项`;
  if (!owner || isUnauthorizedError(shots.error))
    return (
      <Link
        to="/login"
        search={{ redirect: `/listings/${encodeURIComponent(displayCode)}` }}
        className="group relative isolate flex min-h-24 items-center gap-3 overflow-hidden rounded-2xl bg-linear-to-br from-primary-soft to-surface-subtle p-4 motion-safe:transition-transform motion-safe:active:scale-[0.98]"
      >
        <span
          aria-hidden
          className="absolute -right-2 -bottom-12 -z-10 size-32 rounded-full bg-primary/10 blur-xl"
        />
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-glass text-primary-soft-foreground shadow-card ring-1 ring-inset ring-highlight backdrop-blur-lg">
          <LockKeyhole aria-hidden size={21} />
        </span>
        <div>
          <h2 className="text-[15px] font-semibold tabular-nums">{title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">会员登录后可查看实拍</p>
        </div>
        <ChevronRight
          aria-hidden
          size={18}
          className="ml-auto shrink-0 text-primary-soft-foreground motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
        />
      </Link>
    );
  if (!shots.data || !galleryItems(shots.data, "member").length)
    return (
      <BrowseEmpty title="暂无可查看的会员实拍">
        <Button variant="outline" onClick={() => void shots.refetch()}>
          刷新实拍
        </Button>
      </BrowseEmpty>
    );
  return (
    <section className="space-y-3 rounded-2xl bg-linear-to-br from-primary-soft/70 to-surface-subtle p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1">
        <h2 className="text-[15px] font-semibold tabular-nums">{title}</h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-glass px-2.5 py-1.5 text-xs font-medium text-primary-soft-foreground ring-1 ring-inset ring-highlight backdrop-blur-md">
          <LockKeyholeOpen aria-hidden size={13} />
          已解锁
        </span>
      </div>
      <MediaGallery
        key={`${owner}/${city ?? ""}/${displayCode}`}
        className="rounded-xl"
        access="member"
        title="会员实拍"
        media={shots.data}
      />
    </section>
  );
}

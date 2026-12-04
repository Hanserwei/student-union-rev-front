import { createWebClient, isUnauthorizedError } from "@student-union/api-client";
import { Button, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { LockKeyhole } from "lucide-react";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { galleryItems } from "../../../lib/media/gallery-items";
import { MediaGallery } from "../../../lib/media-gallery";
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
        <Skeleton className="aspect-[4/5] w-full rounded-xl md:max-h-[68dvh]" />
      </div>
    );
  const title = `会员实拍 · 共 ${count} 项`;
  if (!owner || isUnauthorizedError(shots.error))
    return (
      <Link
        to="/login"
        search={{ redirect: `/listings/${encodeURIComponent(displayCode)}` }}
        className="flex min-h-11 items-center gap-3 rounded-xl border border-border bg-card p-4 active:bg-accent"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
          <LockKeyhole aria-hidden size={16} />
        </span>
        <div>
          <h2 className="text-sm font-semibold tabular-nums">{title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">会员登录后可查看实拍</p>
        </div>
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
    <section className="space-y-2">
      <h2 className="text-sm font-semibold tabular-nums">{title}</h2>
      <MediaGallery
        key={`${owner}/${city ?? ""}/${displayCode}`}
        access="member"
        title="会员实拍"
        media={shots.data}
      />
    </section>
  );
}

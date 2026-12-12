import { Button } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useMemberKey } from "../../../lib/member-api";
import { Pagination } from "../../../lib/pagination";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { ActivityCard } from "./activity-card";
import { activitiesOptions } from "./queries";

const route = getRouteApi("/me_/activities/");

export function ActivitiesPage(): ReactElement {
  const { page, size } = route.useSearch();
  const navigate = route.useNavigate();
  const list = useQuery(activitiesOptions(useMemberKey(), page, size));
  function changePage(page: number): void {
    void navigate({ search: { page, size } });
  }
  if (list.isPending) return <ReaderSkeleton />;
  if (list.isError) return <QueryError error={list.error} retry={() => void list.refetch()} />;
  const items = list.data.items ?? [];
  return (
    <section aria-label="限时活动" className="space-y-4">
      {items.length ? (
        <ul className="grid gap-5 divide-y divide-border/75">
          {items.map((activity) => (
            <li key={activity.id ?? activity.title} className="min-w-0 pb-5 last:pb-0">
              <ActivityCard activity={activity} />
            </li>
          ))}
        </ul>
      ) : (
        <BrowseEmpty title={page ? "本页暂无活动" : "当前没有进行中的限时活动"}>
          {page ? (
            <Button variant="outline" onClick={() => changePage(0)}>
              回到第一页
            </Button>
          ) : (
            <Button variant="outline" onClick={() => void list.refetch()}>
              刷新活动
            </Button>
          )}
        </BrowseEmpty>
      )}
      <Pagination
        page={page}
        size={size}
        total={list.data.totalElements ?? 0}
        onPage={changePage}
      />
    </section>
  );
}

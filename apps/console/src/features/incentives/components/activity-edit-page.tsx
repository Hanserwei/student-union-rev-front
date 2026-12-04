import { Skeleton } from "@student-union/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { activityOptions, configKey } from "../api/config";
import { ActivityEditor } from "./activity-editor";

export function ActivityEditPage({ id }: { id?: string }): ReactElement {
  const query = useQuery(activityOptions(id ?? "")),
    client = useQueryClient(),
    navigate = useNavigate();
  const [generation, setGeneration] = useState(0);
  const saved = async () => {
    await client.invalidateQueries({ queryKey: configKey, refetchType: "none" });
    await navigate({ to: "/admin/incentives/activities", search: {} });
  };
  return (
    <section className="grid min-w-0 gap-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">{id ? "编辑活动" : "新建活动"}</h1>
        <Link
          className="inline-flex min-h-11 items-center text-sm text-primary underline md:min-h-8"
          to="/admin/incentives/activities"
          search={{}}
        >
          返回活动列表
        </Link>
      </header>
      {!id ? (
        <ActivityEditor key="new" onSaved={saved} />
      ) : query.isError ? (
        <ProblemNotice error={query.error} onRetry={() => void query.refetch()} />
      ) : query.data && query.isFetchedAfterMount ? (
        <ActivityEditor
          key={id + generation}
          existing={{ id, row: query.data }}
          onSaved={saved}
          onRefresh={async () => {
            if ((await query.refetch()).isSuccess) setGeneration((v) => v + 1);
          }}
        />
      ) : (
        <Skeleton className="h-96" />
      )}
    </section>
  );
}

import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { BrowseEmpty } from "../../../lib/browse-empty";
import { useMemberKey } from "../../../lib/member-api";
import { QueryError } from "../../../lib/query-error";
import { ReaderSkeleton } from "../../../lib/reader-skeleton";
import { tasksOptions } from "../api/assets";
import { TaskCard } from "./task-card";

export function TasksPage(): ReactElement {
  const owner = useMemberKey();
  const tasks = useQuery(tasksOptions(owner));
  return (
    <section aria-label="会员任务" className="grid gap-4">
      <h1 className="sr-only">任务中心</h1>
      {tasks.isError ? (
        <QueryError error={tasks.error} retry={() => void tasks.refetch()} />
      ) : tasks.isPending || !owner ? (
        <ReaderSkeleton />
      ) : tasks.data.length ? (
        <>
          <p className="px-1 text-sm text-muted-foreground tabular-nums">
            共 {tasks.data.length} 项任务 ·{" "}
            <strong className="font-semibold text-primary">
              {tasks.data.filter((task) => task.status === "CLAIMABLE").length} 项可领取
            </strong>
          </p>
          <ul aria-label="任务列表" className="grid gap-4">
            {tasks.data.map((task) => (
              <TaskCard
                key={`${owner}/${task.id ?? task.code ?? task.title}`}
                task={task}
                owner={owner}
              />
            ))}
          </ul>
        </>
      ) : (
        <BrowseEmpty title="当前暂无开放任务">
          <Link to="/me" className="inline-flex min-h-11 items-center px-3 text-sm text-primary">
            返回会员中心
          </Link>
        </BrowseEmpty>
      )}
    </section>
  );
}

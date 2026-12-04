import { Badge, Button, Card, Skeleton } from "@student-union/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { ChevronDown, ChevronRight } from "lucide-react";
import { type ReactElement, useState } from "react";
import { DataTable } from "../../../lib/data-table";
import { ProblemNotice } from "../../../lib/problem-notice";
import { type Tag, type TagGroup, tagGroupOptions } from "../api/tags";
import { GroupEditor } from "./group-editor";
import { TagEditor } from "./tag-editor";

const route = getRouteApi("/admin/tags");
type Editor = { kind: "group"; value?: TagGroup } | { kind: "tag"; groupId: string; value?: Tag };
export function TagsPage(): ReactElement {
  const { groupId } = route.useSearch();
  const navigate = route.useNavigate();
  const groups = useQuery(tagGroupOptions());
  const cache = useQueryClient();
  const [edit, setEdit] = useState<Editor>();
  async function refresh(): Promise<void> {
    await cache.invalidateQueries({ queryKey: tagGroupOptions().queryKey });
    setEdit(undefined);
  }
  return (
    <div className="grid gap-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold tracking-tight">标签字典</h1>
        <Button onClick={() => setEdit({ kind: "group" })}>新建标签组</Button>
      </header>
      {groups.isPending ? (
        <Skeleton className="h-32" />
      ) : groups.error ? (
        <ProblemNotice error={groups.error} onRetry={() => void groups.refetch()} />
      ) : !groups.data.length ? (
        <Card>尚无标签组。请先新建标签组。</Card>
      ) : (
        groups.data.map((g) => {
          const expanded = Boolean(g.id && g.id === groupId);
          return (
            <Card key={g.id ?? g.code} className="grid min-w-0 gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <Button
                    variant="ghost"
                    disabled={!g.id}
                    aria-expanded={expanded}
                    onClick={() => void navigate({ search: expanded ? {} : { groupId: g.id } })}
                  >
                    {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}{" "}
                    {g.name ?? g.code}
                  </Button>
                  <span className="font-mono text-xs text-muted-foreground">{g.code}</span>
                  <Badge variant={g.enabled ? "success" : "secondary"}>
                    {g.enabled ? "启用" : "停用"}
                  </Badge>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {g.multiSelect ? "多选" : "单选"} · {g.tags?.length ?? 0} 项 · 排序{" "}
                    {g.sortOrder}
                  </span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!g.id}
                  onClick={() => setEdit({ kind: "group", value: g })}
                >
                  编辑标签组
                </Button>
              </div>
              {expanded && g.id && (
                <div className="grid gap-2 border-t border-border pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    className="justify-self-start"
                    onClick={() => {
                      if (g.id) setEdit({ kind: "tag", groupId: g.id });
                    }}
                  >
                    新增标签
                  </Button>
                  <DataTable
                    rows={g.tags ?? []}
                    rowKey={(r) => r.id ?? r.code ?? ""}
                    onRetry={() => void groups.refetch()}
                    emptyText="该组尚无标签。"
                    columns={[
                      {
                        header: "标签",
                        cell: (t) => (
                          <div>
                            {t.name}
                            <div className="font-mono text-xs text-muted-foreground">{t.code}</div>
                          </div>
                        ),
                      },
                      { header: "说明", cell: (t) => t.description || "无说明" },
                      { header: "快捷筛选", cell: (t) => (t.quickFilter ? "是" : "否") },
                      { header: "状态", cell: (t) => (t.enabled ? "启用" : "停用") },
                      { header: "排序", cell: (t) => t.sortOrder },
                      {
                        header: "操作",
                        cell: (t) => (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={!t.id}
                            onClick={() => {
                              if (g.id) setEdit({ kind: "tag", groupId: g.id, value: t });
                            }}
                          >
                            编辑标签
                          </Button>
                        ),
                      },
                    ]}
                  />
                </div>
              )}
            </Card>
          );
        })
      )}
      {edit?.kind === "group" && (
        <GroupEditor group={edit.value} onClose={() => setEdit(undefined)} onRefresh={refresh} />
      )}
      {edit?.kind === "tag" && (
        <TagEditor
          groups={groups.data ?? []}
          groupId={edit.groupId}
          tag={edit.value}
          onClose={() => setEdit(undefined)}
          onRefresh={refresh}
        />
      )}
    </div>
  );
}

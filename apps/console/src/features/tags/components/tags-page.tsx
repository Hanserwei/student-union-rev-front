import { DownOutlined, PlusOutlined, RightOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Button, Card, Empty, Skeleton, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { DataTable } from "../../../lib/data-table";
import { ProblemNotice } from "../../../lib/problem-notice";
import { type TagGroup, type Tag as TagItem, tagGroupOptions } from "../api/tags";
import { GroupEditor } from "./group-editor";
import { TagEditor } from "./tag-editor";

const route = getRouteApi("/admin/tags");

type Editor =
  | { kind: "group"; value?: TagGroup }
  | { kind: "tag"; groupId: string; value?: TagItem };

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
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Title level={3} className="m-0!">
          标签字典
        </Typography.Title>
        <Button
          type="primary"
          autoInsertSpace={false}
          icon={<PlusOutlined aria-hidden="true" />}
          onClick={() => setEdit({ kind: "group" })}
        >
          新建标签组
        </Button>
      </header>
      {groups.isPending ? (
        <Card>
          <Skeleton active paragraph={{ rows: 4 }} />
        </Card>
      ) : groups.error ? (
        <ProblemNotice error={groups.error} onRetry={() => void groups.refetch()} />
      ) : !groups.data.length ? (
        <Card>
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="尚无标签组。请先新建标签组。" />
        </Card>
      ) : (
        groups.data.map((group) => {
          const expanded = Boolean(group.id && group.id === groupId);
          return (
            <Card key={group.id ?? group.code} size="small">
              <div className="grid min-w-0 gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Space wrap size="small">
                    <Button
                      type="text"
                      autoInsertSpace={false}
                      disabled={!group.id}
                      aria-expanded={expanded}
                      icon={
                        expanded ? (
                          <DownOutlined aria-hidden="true" />
                        ) : (
                          <RightOutlined aria-hidden="true" />
                        )
                      }
                      onClick={() =>
                        void navigate({ search: expanded ? {} : { groupId: group.id } })
                      }
                    >
                      {group.name ?? group.code}
                    </Button>
                    <Typography.Text type="secondary" className="font-mono text-xs">
                      {group.code}
                    </Typography.Text>
                    <Tag variant="filled" color={group.enabled ? "success" : "default"}>
                      {group.enabled ? "启用" : "停用"}
                    </Tag>
                    <Typography.Text type="secondary" className="text-xs tabular-nums">
                      {group.multiSelect ? "多选" : "单选"} · {group.tags?.length ?? 0} 项 · 排序{" "}
                      {group.sortOrder}
                    </Typography.Text>
                  </Space>
                  <Button
                    size="small"
                    autoInsertSpace={false}
                    disabled={!group.id}
                    onClick={() => setEdit({ kind: "group", value: group })}
                  >
                    编辑标签组
                  </Button>
                </div>
                {expanded && group.id && (
                  <div className="grid gap-3 border-t border-[var(--ant-color-border-secondary)] pt-3">
                    <div>
                      <Button
                        size="small"
                        autoInsertSpace={false}
                        icon={<PlusOutlined aria-hidden="true" />}
                        onClick={() => {
                          if (group.id) setEdit({ kind: "tag", groupId: group.id });
                        }}
                      >
                        新增标签
                      </Button>
                    </div>
                    <DataTable
                      rows={group.tags ?? []}
                      rowKey={(r) => r.id ?? r.code ?? ""}
                      onRetry={() => void groups.refetch()}
                      emptyText="该组尚无标签。"
                      columns={[
                        {
                          header: "标签",
                          cell: (item) => (
                            <div>
                              <div>{item.name}</div>
                              <Typography.Text type="secondary" className="font-mono text-xs">
                                {item.code}
                              </Typography.Text>
                            </div>
                          ),
                        },
                        { header: "说明", cell: (item) => item.description || "无说明" },
                        {
                          header: "快捷筛选",
                          cell: (item) => (
                            <Tag
                              variant="filled"
                              color={item.quickFilter ? "processing" : "default"}
                            >
                              {item.quickFilter ? "是" : "否"}
                            </Tag>
                          ),
                        },
                        {
                          header: "状态",
                          cell: (item) => (
                            <Tag variant="filled" color={item.enabled ? "success" : "default"}>
                              {item.enabled ? "启用" : "停用"}
                            </Tag>
                          ),
                        },
                        {
                          header: "排序",
                          cell: (item) => <span className="tabular-nums">{item.sortOrder}</span>,
                        },
                        {
                          header: "操作",
                          cell: (item) => (
                            <Button
                              size="small"
                              type="link"
                              autoInsertSpace={false}
                              disabled={!item.id}
                              onClick={() => {
                                if (group.id)
                                  setEdit({ kind: "tag", groupId: group.id, value: item });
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
              </div>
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

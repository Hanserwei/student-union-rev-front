import { PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { App, Button, Card, Col, Empty, Input, Row, Skeleton, Space, Typography } from "antd";
import { type ReactElement, useEffect, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { useRowUpdates } from "../../../lib/use-row-updates";
import {
  deleteTag,
  deleteTagGroup,
  type TagFlag,
  type TagGroup,
  type Tag as TagItem,
  tagGroupOptions,
} from "../api/tags";
import { GroupEditor } from "./group-editor";
import { TagEditor } from "./tag-editor";
import { filterTagGroups } from "./tag-filter";
import { TagGroupDetail } from "./tag-group-detail";
import { TagGroupList } from "./tag-group-list";

const route = getRouteApi("/admin/tags");

type Editor =
  | { kind: "group"; value?: TagGroup }
  | { kind: "tag"; groupId: string; value?: TagItem };
type Deletion = { kind: "group"; value: TagGroup } | { kind: "tag"; value: TagItem };

export function TagsPage(): ReactElement {
  const { groupId, q } = route.useSearch();
  const navigate = route.useNavigate();
  const groups = useQuery(tagGroupOptions());
  const cache = useQueryClient();
  const { message } = App.useApp();
  const [typing, setTyping] = useState<{ value: string }>();
  const keyword = typing?.value ?? q ?? "";
  const updates = useRowUpdates<TagFlag>();
  const [edit, setEdit] = useState<Editor>();
  const [deletion, setDeletion] = useState<Deletion>();

  const allGroups = groups.data ?? [];
  const trimmedKeyword = keyword.trim();
  const visibleGroups = filterTagGroups(allGroups, keyword);
  const activeItem =
    visibleGroups.find((item) => item.group.id && item.group.id === groupId) ?? visibleGroups[0];

  const staleGroupId =
    typing === undefined &&
    groups.isSuccess &&
    groups.isFetchedAfterMount &&
    groups.fetchStatus === "idle" &&
    Boolean(groupId) &&
    !visibleGroups.some(({ group }) => group.id === groupId);

  useEffect(() => {
    // 缓存的旧字典可能缺少刚创建的分组，须等本次读取完成后再修正深链接。
    if (!staleGroupId) return;
    void navigate({
      search: (old) =>
        old.groupId === groupId && old.q === q ? { ...old, groupId: undefined } : old,
      replace: true,
      resetScroll: false,
    });
  }, [staleGroupId, groupId, q, navigate]);

  async function changeKeyword(value: string): Promise<void> {
    // 路由守卫可能仍在读取会话。输入期间立即过滤，路由提交后由 URL 接管。
    const pending = { value };
    setTyping(pending);
    try {
      await navigate({
        search: (old) => ({ ...old, q: value || undefined }),
        replace: true,
        resetScroll: false,
      });
    } finally {
      setTyping((current) => (current === pending ? undefined : current));
    }
  }

  async function refresh(): Promise<void> {
    await cache.invalidateQueries({ queryKey: tagGroupOptions().queryKey });
  }
  async function finishEditing(): Promise<void> {
    await refresh();
    setEdit((current) => (current === edit ? undefined : current));
  }

  return (
    <div className="grid min-w-0 gap-4">
      <header data-tour="tags-header" className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Title level={3} className="m-0!">
          标签字典
        </Typography.Title>
        <Space wrap size="small">
          <Input
            allowClear
            value={keyword}
            onChange={(event) => void changeKeyword(event.target.value)}
            placeholder="搜索标签组、标签或编码"
            aria-label="搜索标签字典"
            prefix={<SearchOutlined aria-hidden="true" />}
            className="w-60!"
          />
          <Button
            type="primary"
            autoInsertSpace={false}
            icon={<PlusOutlined aria-hidden="true" />}
            onClick={() => setEdit({ kind: "group" })}
          >
            新建标签组
          </Button>
        </Space>
      </header>
      {groups.isPending ? (
        <Card>
          <Skeleton active paragraph={{ rows: 4 }} />
        </Card>
      ) : groups.error ? (
        <ProblemNotice error={groups.error} onRetry={() => void groups.refetch()} />
      ) : allGroups.length === 0 ? (
        <Card>
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="尚无标签组。请先新建标签组。" />
        </Card>
      ) : !activeItem ? (
        <Card size="small">
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有匹配的标签组或标签">
            <Button size="small" autoInsertSpace={false} onClick={() => void changeKeyword("")}>
              清空搜索
            </Button>
          </Empty>
        </Card>
      ) : (
        <Row gutter={[16, 16]} align="top">
          <Col xs={24} lg={8} xl={7}>
            <TagGroupList
              items={visibleGroups}
              totalCount={allGroups.length}
              activeGroupId={activeItem?.group.id}
              searching={Boolean(trimmedKeyword)}
              onSelect={(nextGroupId) =>
                void navigate({
                  search: (old) => ({ ...old, groupId: nextGroupId }),
                  resetScroll: false,
                })
              }
            />
          </Col>
          <Col xs={24} lg={16} xl={17}>
            <TagGroupDetail
              key={activeItem.group.id ?? activeItem.group.code}
              item={activeItem}
              keyword={trimmedKeyword}
              updates={updates}
              onClearSearch={() => void changeKeyword("")}
              onEditGroup={(group) => setEdit({ kind: "group", value: group })}
              onDeleteGroup={(group) => setDeletion({ kind: "group", value: group })}
              onAddTag={(targetGroupId) => setEdit({ kind: "tag", groupId: targetGroupId })}
              onEditTag={(targetGroupId, tag) =>
                setEdit({ kind: "tag", groupId: targetGroupId, value: tag })
              }
              onDeleteTag={(tag) => setDeletion({ kind: "tag", value: tag })}
              onRefresh={refresh}
              onReload={async () => (await groups.refetch()).isSuccess}
            />
          </Col>
        </Row>
      )}
      {deletion && (
        <ReasonDialog
          title={deletion.kind === "group" ? "删除标签组" : "删除标签"}
          description={
            deletion.kind === "group"
              ? `即将永久删除标签组「${deletion.value.name ?? deletion.value.code}」（${deletion.value.code}），删除后不可恢复。`
              : `即将永久删除标签「${deletion.value.name ?? deletion.value.code}」（${deletion.value.code}），删除后不可恢复。`
          }
          onConfirm={async (reason) => {
            if (deletion.kind === "group") {
              const deletedIndex = visibleGroups.findIndex(
                ({ group }) => group.id === deletion.value.id,
              );
              const nextGroup = visibleGroups[deletedIndex + 1] ?? visibleGroups[deletedIndex - 1];
              await deleteTagGroup(deletion.value, reason);
              message.success("已删除标签组");
              if (groupId === deletion.value.id || activeItem?.group.id === deletion.value.id) {
                // 先完成路由切换再失效查询，避免刷新期间 staleGroupId 副作用把目标分组覆盖为空。
                await navigate({
                  search: (old) =>
                    old.groupId === groupId && old.q === q
                      ? { ...old, groupId: nextGroup?.group.id }
                      : old,
                  replace: true,
                });
              }
            } else {
              await deleteTag(deletion.value, reason);
              message.success("已删除标签");
            }
            await refresh();
          }}
          onDismiss={() => setDeletion(undefined)}
          onRefresh={() => void refresh()}
        />
      )}
      {edit?.kind === "group" && (
        <GroupEditor
          group={edit.value}
          onClose={() => setEdit(undefined)}
          onRefresh={finishEditing}
        />
      )}
      {edit?.kind === "tag" && (
        <TagEditor
          groups={allGroups}
          groupId={edit.groupId}
          tag={edit.value}
          onClose={() => setEdit(undefined)}
          onRefresh={finishEditing}
        />
      )}
    </div>
  );
}

import { DeleteOutlined, OrderedListOutlined } from "@ant-design/icons";
import { isConflictError } from "@student-union/api-client";
import { useMutation } from "@tanstack/react-query";
import { Alert, App, Button, Card, Checkbox, Empty, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { BatchConfirmDialog } from "../../../lib/batch";
import { ProblemNotice } from "../../../lib/problem-notice";
import { batchDeleteShots, deleteShot, reorderShots } from "../api/real-shots";
import type { OperationProps } from "./listing-operations";
import { MemberMediaOrder } from "./member-media-order";
import { MemberMediaUpload } from "./member-media-upload";

const MAX_BATCH_DELETE = 50;

export function MemberMedia({
  listingId,
  detail: latest,
  cityCode,
  onChanged,
  refresh,
}: OperationProps): ReactElement {
  // 操作表单和排序草稿绑定打开时的档案快照，后台刷新不能推进待提交的版本。
  const [detail] = useState(latest);
  const { message } = App.useApp();
  const [reordering, setReordering] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadLockedError, setUploadLockedError] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBatchDelete, setConfirmBatchDelete] = useState(false);

  const shots = detail.memberMedia ?? [];
  const identifiedShots = shots.filter((shot): shot is typeof shot & { id: string } =>
    Boolean(shot.id),
  );
  const selectableIds = identifiedShots.map((shot) => shot.id);
  const selectedSet = new Set(selectedIds);
  const allSelected =
    selectableIds.length > 0 &&
    selectedIds.length === Math.min(selectableIds.length, MAX_BATCH_DELETE);
  const indeterminate = selectedIds.length > 0 && !allSelected;

  const del = useMutation({
    mutationFn: async (id: string) =>
      await onChanged(await deleteShot(listingId, cityCode, detail.version, id)),
  });
  const batchDel = useMutation({
    mutationFn: async (mediaIds: string[]) =>
      await batchDeleteShots(listingId, cityCode, detail.version, mediaIds),
    onSuccess: async (result, mediaIds) => {
      message.success(`已删除 ${mediaIds.length} 条会员实拍`);
      setSelectedIds([]);
      await onChanged(result);
    },
  });
  const reorder = useMutation({
    mutationFn: async (orderedMediaIds: string[]) =>
      await reorderShots(listingId, cityCode, detail.version, orderedMediaIds),
    onSuccess: async (result) => {
      message.success("已更新排序");
      setReordering(false);
      await onChanged(result);
    },
  });

  const reorderConflict = isConflictError(reorder.error);
  // 写操作共享档案版本；任一操作进行中、遇到版本冲突或上传中断时，须等待写回或刷新详情。
  const locked =
    uploading ||
    uploadLockedError ||
    del.isPending ||
    batchDel.isPending ||
    reorder.isPending ||
    reorderConflict ||
    isConflictError(del.error) ||
    isConflictError(batchDel.error);

  function toggleOne(id: string, checked: boolean): void {
    setSelectedIds((prev) => {
      if (!checked) return prev.filter((item) => item !== id);
      if (prev.includes(id)) return prev;
      if (prev.length >= MAX_BATCH_DELETE) {
        message.warning(`单次批量删除最多选择 ${MAX_BATCH_DELETE} 条实拍`);
        return prev;
      }
      return [...prev, id];
    });
  }

  function toggleAll(checked: boolean): void {
    if (!checked) {
      setSelectedIds([]);
      return;
    }
    if (selectableIds.length > MAX_BATCH_DELETE) {
      message.warning(
        `单次批量删除最多选择 ${MAX_BATCH_DELETE} 条实拍，已截取前 ${MAX_BATCH_DELETE} 条`,
      );
      setSelectedIds(selectableIds.slice(0, MAX_BATCH_DELETE));
      return;
    }
    setSelectedIds(selectableIds);
  }

  return (
    <Card
      size="small"
      title="会员实拍管理"
      extra={
        shots.length >= 2 && identifiedShots.length === shots.length && !reordering ? (
          <Button
            size="small"
            autoInsertSpace={false}
            icon={<OrderedListOutlined aria-hidden="true" />}
            disabled={locked}
            onClick={() => {
              reorder.reset();
              setSelectedIds([]);
              setReordering(true);
            }}
          >
            调整顺序
          </Button>
        ) : undefined
      }
    >
      <div className="grid gap-4">
        <Alert
          type={reordering ? "info" : "warning"}
          showIcon
          title={
            reordering
              ? "拖拽或使用快捷按钮调整会员实拍展示顺序，仅重排不会使已有核验结论失效。"
              : "增删实拍将使已有核验结论失效，请重新核验；新上传实拍将自动排在末尾。"
          }
        />
        {reordering ? (
          <MemberMediaOrder
            shots={identifiedShots}
            busy={reorder.isPending}
            locked={locked}
            onCancel={() => setReordering(false)}
            onSave={(ids) => reorder.mutate(ids)}
          />
        ) : shots.length > 0 ? (
          <div className="grid gap-2">
            {selectableIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ant-color-border-secondary)] bg-[var(--ant-color-fill-quaternary)] px-3 py-2">
                <Checkbox
                  checked={allSelected}
                  indeterminate={indeterminate}
                  disabled={locked}
                  onChange={(event) => toggleAll(event.target.checked)}
                >
                  全选
                </Checkbox>
                <Space size="small" wrap>
                  {selectedIds.length > 0 && (
                    <Button
                      type="link"
                      size="small"
                      autoInsertSpace={false}
                      disabled={locked}
                      onClick={() => setSelectedIds([])}
                      className="px-1!"
                    >
                      清空选择
                    </Button>
                  )}
                  <Button
                    size="small"
                    danger
                    autoInsertSpace={false}
                    icon={<DeleteOutlined aria-hidden="true" />}
                    disabled={locked || selectedIds.length === 0}
                    onClick={() => {
                      batchDel.reset();
                      setConfirmBatchDelete(true);
                    }}
                  >
                    批量删除所选（{selectedIds.length}）
                  </Button>
                </Space>
              </div>
            )}
            <ul className="m-0 list-none divide-y divide-[var(--ant-color-border-secondary)] p-0">
              {shots.map((shot) => {
                const shotId = shot.id;
                return (
                  <li
                    className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                    key={shotId ?? shot.sortOrder}
                  >
                    <Space wrap size="small">
                      <Checkbox
                        aria-label={`选择实拍 ${shot.sortOrder + 1}`}
                        checked={Boolean(shotId && selectedSet.has(shotId))}
                        disabled={locked || !shotId}
                        onChange={(event) => {
                          if (shotId) toggleOne(shotId, event.target.checked);
                        }}
                      />
                      <Tag variant="filled">{shot.mediaType === "VIDEO" ? "视频" : "图片"}</Tag>
                      <Typography.Text className="tabular-nums">
                        排序 {shot.sortOrder}
                      </Typography.Text>
                      <Tag variant="filled" color={shot.hasThumbnail ? "processing" : "default"}>
                        {shot.hasThumbnail ? "有缩略图" : "无缩略图"}
                      </Tag>
                    </Space>
                    <Button
                      size="small"
                      danger
                      autoInsertSpace={false}
                      icon={<DeleteOutlined aria-hidden="true" />}
                      disabled={locked || !shotId}
                      onClick={() => {
                        if (shotId) del.mutate(shotId);
                      }}
                    >
                      删除实拍
                    </Button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="此档案暂无会员实拍。" />
        )}
        <ProblemNotice
          error={reorder.error}
          conflictMessage="列表顺序或数据已被他人修改"
          retryLabel={reorderConflict ? "刷新最新顺序" : undefined}
          onRetry={refresh}
        />
        <ProblemNotice error={del.error} onRetry={refresh} />
        <ProblemNotice error={batchDel.error} onRetry={refresh} />
        <MemberMediaUpload
          listingId={listingId}
          cityCode={cityCode}
          initialVersion={detail.version}
          locked={locked || reordering}
          onBusyChange={setUploading}
          onLockedErrorChange={setUploadLockedError}
          onChanged={onChanged}
          onRefresh={refresh}
        />
      </div>
      {confirmBatchDelete && (
        <BatchConfirmDialog
          title="批量删除会员实拍"
          description={`确定删除已选的 ${selectedIds.length} 条会员实拍吗？删除实拍将使已有核验结论失效，请重新核验。`}
          confirmText="确认批量删除"
          danger
          onCancel={() => setConfirmBatchDelete(false)}
          onRefresh={refresh}
          onConfirm={async () => {
            await batchDel.mutateAsync(selectedIds);
          }}
        />
      )}
    </Card>
  );
}

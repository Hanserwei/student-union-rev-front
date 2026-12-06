import { formatUtc } from "@student-union/domain";
import { useQuery } from "@tanstack/react-query";
import { Tag } from "antd";
import type { ReactElement } from "react";
import { toOrderItems } from "../../../lib/order-list";
import { ReorderDialog } from "../../../lib/reorder-dialog";
import { type Activity, allActivitiesOptions, reorderActivities } from "../api/config";
import { activityLabels } from "../schemas/search";

interface ActivityReorderDialogProps {
  onClose: () => void;
  onSaved: () => Promise<void>;
}

/**
 * 限时活动独立排序弹窗：拉取全量活动（不受列表筛选或分页限制），保存后按从上到下写入连续序号。
 */
export function ActivityReorderDialog({
  onClose,
  onSaved,
}: ActivityReorderDialogProps): ReactElement {
  const query = useQuery(allActivitiesOptions);
  const rows = (query.data ?? []).filter((r): r is Activity & { id: string } => Boolean(r.id));

  return (
    <ReorderDialog
      title="调整活动排序"
      description="拖拽或使用快捷按钮调整限时活动展示顺序，不会变更各活动的发布状态。"
      items={rows.map((r) => ({
        key: r.id,
        title: r.title || r.id,
        subtitle:
          r.startsAt && r.endsAt ? `${formatUtc(r.startsAt)} ~ ${formatUtc(r.endsAt)}` : undefined,
        badge: r.publishStatus ? (
          <Tag
            variant="filled"
            color={r.publishStatus === "PUBLISHED" ? "success" : "default"}
            className="m-0!"
          >
            {activityLabels[r.publishStatus]}
          </Tag>
        ) : undefined,
        currentOrder: r.sortOrder,
        version: r.version,
      }))}
      loading={query.isPending}
      loadError={query.error}
      onReload={async () => {
        await query.refetch({ throwOnError: true });
      }}
      emptyDescription="暂无限时活动。"
      onSave={async (ordered) => {
        await reorderActivities(toOrderItems(ordered));
        await onSaved();
      }}
      onClose={onClose}
    />
  );
}

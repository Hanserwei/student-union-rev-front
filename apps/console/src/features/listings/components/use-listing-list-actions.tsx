import type { components } from "@student-union/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { RowActions } from "../../../lib/row-actions";
import { listingKey } from "../api/queries";
import { changeListing, deleteListing } from "../api/update";

export type ListingRow = components["schemas"]["AdminListingRow"];

type RowModal = { kind: "unpublish" | "delete"; row: ListingRow };

interface ListingListActionsState {
  renderActions: (row: ListingRow) => ReactElement;
  notice: ReactElement | null;
  dialog: ReactElement | null;
}

export function useListingListActions(fallbackCityCode: string): ListingListActionsState {
  const client = useQueryClient();
  const { message } = App.useApp();
  const [modal, setModal] = useState<RowModal>();

  async function refreshAll(): Promise<void> {
    await client.invalidateQueries({ queryKey: listingKey });
  }

  const publish = useMutation({
    mutationFn: async (row: ListingRow) => {
      if (!row.id) throw new Error("缺少档案编号。");
      await changeListing(row.id, row.cityCode ?? fallbackCityCode, row.version, {
        type: "publish",
      });
    },
    onSuccess: async () => {
      message.success("已发布档案");
      await refreshAll();
    },
  });

  function renderActions(row: ListingRow): ReactElement {
    const published = row.publishStatus === "PUBLISHED";
    const canPublish = row.complianceStatus === "VERIFIED";
    const items = [
      published
        ? {
            label: "下架档案",
            destructive: true,
            onClick: () => {
              publish.reset();
              setModal({ kind: "unpublish", row });
            },
          }
        : {
            label: "发布档案",
            disabled: publish.isPending || !canPublish,
            ...(!canPublish ? { disabledReason: "完成合规核验后可发布" } : {}),
            onClick: () => publish.mutate(row),
          },
      {
        label: "删除档案",
        destructive: true,
        separatorBefore: true,
        disabled: published,
        ...(published ? { disabledReason: "请先下架后再删除" } : {}),
        onClick: () => {
          publish.reset();
          setModal({ kind: "delete", row });
        },
      },
    ];
    return (
      <RowActions
        label={row.displayCode ?? row.stageName ?? "档案"}
        disabled={!row.id}
        items={items}
      />
    );
  }

  const notice = publish.error ? (
    <ProblemNotice
      error={publish.error}
      onRetry={() => {
        publish.reset();
        void refreshAll();
      }}
    />
  ) : null;

  const dialog = modal ? (
    <ReasonDialog
      title={modal.kind === "delete" ? "删除档案" : "下架档案"}
      description={
        modal.kind === "delete"
          ? `即将永久删除档案 ${modal.row.displayCode ?? modal.row.id}${modal.row.stageName ? `（${modal.row.stageName}）` : ""}，并级联清理公开素材、实拍原件、历史别名与收藏。删除后不可恢复。`
          : `即将下架档案 ${modal.row.displayCode ?? modal.row.id}${modal.row.stageName ? `（${modal.row.stageName}）` : ""}，下架后将停止公开展示。`
      }
      onDismiss={() => setModal(undefined)}
      onRefresh={() => void refreshAll()}
      onConfirm={async (reason) => {
        if (!modal.row.id) throw new Error("缺少档案编号。");
        const rowCity = modal.row.cityCode ?? fallbackCityCode;
        if (modal.kind === "delete") {
          await deleteListing(modal.row.id, rowCity, modal.row.version, reason);
          message.success("已删除档案");
        } else {
          await changeListing(modal.row.id, rowCity, modal.row.version, {
            type: "unpublish",
            reason,
          });
          message.success("已下架档案");
        }
        await refreshAll();
      }}
    />
  ) : null;

  return { renderActions, notice, dialog };
}

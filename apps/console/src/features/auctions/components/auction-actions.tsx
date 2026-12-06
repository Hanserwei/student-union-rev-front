import { LoadingOutlined } from "@ant-design/icons";
import { isConflictError } from "@student-union/api-client";
import { useMutation } from "@tanstack/react-query";
import { Alert, Button, Modal, Space, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import {
  auctionDeleteBlockReason,
  cancelAuction,
  changeStatus,
  deleteAuction,
} from "../api/mutations";
import type { AuctionDetail } from "../api/queries";

interface Props {
  auctionId: string;
  detail: AuctionDetail;
  now: number;
  refresh: () => Promise<void>;
  onDeleted: () => Promise<void>;
}

export function AuctionActions({
  auctionId,
  detail,
  now,
  refresh,
  onDeleted,
}: Props): ReactElement {
  const [settleVersion, setSettleVersion] = useState<number | null>(null);
  const [receipt, setReceipt] = useState("");
  const action = useMutation({
    // 避免恢复网络后延迟执行交割，操作员应先重新核对最新状态。
    networkMode: "always",
    mutationFn: ({ kind, version }: { kind: "activate" | "settle"; version: number }) =>
      changeStatus(kind, auctionId, version),
    onSuccess: async (_result, { kind }) => {
      setReceipt(kind === "activate" ? "场次已上架。" : "场次交割完成。");
      setSettleVersion(null);
      await refresh();
    },
  });
  const blocked = action.isPending || isConflictError(action.error);

  function recover(): void {
    setSettleVersion(null);
    action.reset();
    void refresh();
  }

  const reversible = detail.status === "ACTIVE" || detail.status === "SCHEDULED";
  const due = now >= Date.parse(detail.effectiveEndsAt ?? "");
  const deleteBlockReason = auctionDeleteBlockReason(detail.status, detail.bidCount);

  return (
    <div className="grid gap-2">
      <Space wrap align="center">
        {detail.status === "SCHEDULED" && (
          <Button
            type="primary"
            autoInsertSpace={false}
            disabled={blocked || !(now < Date.parse(detail.scheduledEndsAt ?? ""))}
            onClick={() => action.mutate({ kind: "activate", version: detail.version })}
          >
            上架场次
          </Button>
        )}
        {detail.status === "ACTIVE" && (
          <>
            <Button
              type="primary"
              autoInsertSpace={false}
              disabled={blocked || !due}
              onClick={() => {
                action.reset();
                setSettleVersion(detail.version);
              }}
            >
              手动交割
            </Button>
            {!due && (
              <Typography.Text type="secondary" className="text-xs">
                实际截止后可手动交割
              </Typography.Text>
            )}
          </>
        )}
        {reversible && (
          <ReasonDialog
            title="取消场次"
            description="确认后将关闭竞拍，按会员顺序全额退回所有冻结持仓。操作理由将记入审计日志。"
            disabled={action.isPending}
            onConfirm={async (reason) => {
              const result = await cancelAuction(auctionId, detail.version, reason);
              setReceipt(
                `已取消场次，退还 ${result.refundedCount} 笔持仓，共 ${result.refundedPointsTotal} 积分。`,
              );
              await refresh();
            }}
            onRefresh={() => void refresh()}
          />
        )}
        <ReasonDialog
          title="删除场次"
          danger
          description={`即将永久删除竞拍场次「${detail.title ?? auctionId}」，删除后不可恢复。`}
          disabled={action.isPending || Boolean(deleteBlockReason)}
          {...(deleteBlockReason ? { disabledReason: deleteBlockReason } : {})}
          onConfirm={async (reason) => {
            await deleteAuction(auctionId, detail.version, reason);
            await onDeleted();
          }}
          onRefresh={() => void refresh()}
        />
      </Space>
      {receipt && <Alert role="status" type="success" showIcon title={receipt} />}
      {settleVersion === null && (
        <ProblemNotice
          error={action.error}
          onRetry={isConflictError(action.error) ? recover : undefined}
        />
      )}
      <Modal
        open={settleVersion !== null}
        title="手动交割"
        destroyOnHidden
        closable={!action.isPending}
        keyboard={!action.isPending}
        mask={{ closable: false }}
        footer={null}
        onCancel={() => {
          if (!action.isPending) {
            setSettleVersion(null);
            action.reset();
          }
        }}
      >
        <div className="mt-3 grid gap-3">
          <Typography.Paragraph type="secondary" className="mb-0!">
            结算该场次的冻结持仓，并向中标会员发放资格。
          </Typography.Paragraph>
          <ProblemNotice
            conflictMessage="场次条件已变化。请核对实际截止时间和最新交割状态。"
            error={action.error}
            onRetry={isConflictError(action.error) ? recover : undefined}
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="text"
              htmlType="button"
              autoInsertSpace={false}
              disabled={action.isPending}
              onClick={() => {
                setSettleVersion(null);
                action.reset();
              }}
            >
              返回
            </Button>
            <Button
              type="primary"
              htmlType="button"
              autoInsertSpace={false}
              {...(action.isPending ? { icon: <LoadingOutlined spin aria-hidden="true" /> } : {})}
              disabled={blocked}
              onClick={() => {
                if (settleVersion !== null)
                  action.mutate({ kind: "settle", version: settleVersion });
              }}
            >
              确认交割
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

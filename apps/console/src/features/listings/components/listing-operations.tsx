import { type components, isConflictError } from "@student-union/api-client";
import { useMutation } from "@tanstack/react-query";
import { Alert, Button, Card, Col, Row, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { changeListing, deleteListing } from "../api/update";
import { availability, availabilityLabels } from "../schemas/search";
import { OperationForm } from "./operation-form";

type Schema = components["schemas"];

export interface OperationProps {
  listingId: string;
  detail: Schema["AdminListingDetail"];
  cityCode: string;
  onChanged: (r: Pick<Schema["ListingChangeResult"], "version">) => Promise<void>;
  onDeleted: () => Promise<void>;
  refresh: () => void;
}

export function ListingOperations({
  listingId,
  detail: latest,
  cityCode,
  onChanged,
  onDeleted,
  refresh,
}: OperationProps): ReactElement {
  // 操作表单和理由弹窗绑定打开时的档案快照，后台刷新不能推进待提交的版本。
  const [detail] = useState(latest);
  const mutation = useMutation({
    mutationFn: async (action: Parameters<typeof changeListing>[3]) =>
      await onChanged(await changeListing(listingId, cityCode, detail.version, action)),
  });
  const busy = mutation.isPending || isConflictError(mutation.error);
  const run = mutation.mutateAsync;

  return (
    <div className="grid gap-4">
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card size="small" title="营业与发布" className="h-full">
            <div className="grid gap-3">
              <Space wrap size="small">
                {availability.options.map((status) => (
                  <Button
                    key={status}
                    autoInsertSpace={false}
                    type={detail.availabilityStatus === status ? "primary" : "default"}
                    disabled={busy || status === detail.availabilityStatus}
                    onClick={() => mutation.mutate({ type: "availability", status })}
                  >
                    {availabilityLabels[status]}
                  </Button>
                ))}
              </Space>
              <div>
                {detail.publishStatus === "PUBLISHED" ? (
                  <ReasonDialog
                    title="下架档案"
                    description="下架后，此档案将停止公开展示。"
                    disabled={busy}
                    onRefresh={refresh}
                    onConfirm={(reason) => run({ type: "unpublish", reason })}
                  />
                ) : (
                  <Button
                    autoInsertSpace={false}
                    disabled={busy || detail.complianceStatus !== "VERIFIED"}
                    onClick={() => mutation.mutate({ type: "publish" })}
                  >
                    发布档案
                  </Button>
                )}
              </div>
              {detail.complianceStatus !== "VERIFIED" && (
                <Typography.Text type="secondary">完成合规核验后可发布。</Typography.Text>
              )}
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card size="small" title="档案改号" className="h-full">
            <div className="grid gap-3">
              <Alert type="warning" showIcon title="改号将使原合规核验结论失效，需重新核验。" />
              <OperationForm
                field="newDisplayCode"
                label="新档案编号"
                action="确认改号"
                refresh={refresh}
                run={(code) => run({ type: "rename", code })}
              />
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card size="small" title="历史别名">
            <div className="grid gap-3">
              {detail.aliases?.length ? (
                <ul className="m-0 list-none divide-y divide-[var(--ant-color-border-secondary)] p-0">
                  {detail.aliases.map((code) => (
                    <li
                      key={code}
                      className="flex items-center justify-between gap-2 py-1.5 text-sm"
                    >
                      <Tag variant="filled" className="m-0! font-mono">
                        {code}
                      </Tag>
                      <Button
                        type="text"
                        size="small"
                        danger
                        autoInsertSpace={false}
                        disabled={busy}
                        onClick={() => mutation.mutate({ type: "alias-delete", code })}
                      >
                        移除 {code}
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <Typography.Text type="secondary">暂无历史别名。</Typography.Text>
              )}
              <OperationForm
                label="历史编号"
                field="aliasCode"
                action="添加别名"
                refresh={refresh}
                run={(code) => run({ type: "alias-add", code })}
              />
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card size="small" title="危险操作" className="h-full">
            <div className="grid gap-3">
              <Alert
                type="warning"
                showIcon
                title="删除档案不可恢复，将级联清理关联公开素材、会员实拍原件、历史别名与会员收藏；已有体验报告的档案将由服务端拒绝。"
              />
              <div>
                <ReasonDialog
                  title="删除档案"
                  danger
                  description={`即将永久删除档案 ${detail.displayCode ?? listingId}${detail.stageName ? `（${detail.stageName}）` : ""}，并级联清理公开素材、实拍原件、历史别名与收藏。删除后不可恢复。`}
                  disabled={busy || detail.publishStatus === "PUBLISHED"}
                  {...(detail.publishStatus === "PUBLISHED"
                    ? { disabledReason: "请先下架后再删除" }
                    : {})}
                  onRefresh={refresh}
                  onConfirm={async (reason) => {
                    await deleteListing(listingId, cityCode, detail.version, reason);
                    await onDeleted();
                  }}
                />
              </div>
              {detail.publishStatus === "PUBLISHED" && (
                <Typography.Text type="secondary">
                  已发布的档案需先下架后才可执行删除。
                </Typography.Text>
              )}
            </div>
          </Card>
        </Col>
      </Row>
      <ProblemNotice error={mutation.error} onRetry={refresh} />
    </div>
  );
}

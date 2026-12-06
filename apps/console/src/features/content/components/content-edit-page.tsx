import { ApiProblemError } from "@student-union/api-client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Card, Skeleton, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import {
  contentDetailOptions,
  contentKey,
  detailToRow,
  refreshAfterContentDeletion,
} from "../api/queries";
import { type ContentKind, contentLabels, listPath } from "../schemas/kinds";
import { DraftEditor } from "./draft-editor";

interface Props {
  kind: ContentKind;
  id?: string;
}

export function ContentEditPage({ kind, id }: Props): ReactElement {
  const options = contentDetailOptions(kind, id ?? "");
  const detail = useQuery(options);
  const client = useQueryClient();
  const navigate = useNavigate();
  const [revision, setRevision] = useState(0);

  const refresh = async () => {
    if ((await detail.refetch()).isSuccess) setRevision((n) => n + 1);
  };
  const saved = async () => {
    await client.invalidateQueries({ queryKey: contentKey, refetchType: "none" });
    await navigate({ to: listPath(kind), search: {} });
  };
  const deleted = async (deletedId: string) => {
    await refreshAfterContentDeletion(client, kind, deletedId);
    await navigate({ to: listPath(kind), search: {} });
  };
  const statusChanged = async (): Promise<void> => {
    await client.invalidateQueries({ queryKey: contentKey, refetchType: "none" });
    // 状态写入已成功。丢弃旧稿，详情只读取一次，成功前保持加载或可重试的错误态。
    const reload = client.resetQueries({ queryKey: options.queryKey, exact: true });
    setRevision((n) => n + 1);
    await reload;
  };
  const unavailable =
    detail.error instanceof ApiProblemError && [401, 403, 404].includes(detail.error.status);
  const editableDetail = unavailable ? undefined : detail.data;
  const currentRow = id && editableDetail ? detailToRow(id, editableDetail) : null;

  return (
    <div className="grid min-w-0 gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Space size="small" wrap align="center">
          <Typography.Title level={3} className="m-0!">
            {id ? "编辑" : "新建"}
            {contentLabels[kind]}
          </Typography.Title>
          {currentRow && (
            <>
              <Tag
                variant="filled"
                color={currentRow.published || currentRow.enabled ? "success" : "default"}
                className="m-0!"
              >
                {currentRow.status}
              </Tag>
              {currentRow.featured && (
                <Tag variant="filled" color="processing" className="m-0!">
                  精选
                </Tag>
              )}
            </>
          )}
        </Space>
        <Link
          className="text-sm text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
          to={listPath(kind)}
          search={{}}
        >
          返回列表
        </Link>
      </header>
      {id && detail.isError && (
        <ProblemNotice error={detail.error} onRetry={() => void refresh()} />
      )}
      {id && detail.isPending && (
        <Card size="small">
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      )}
      {id && editableDetail && (
        <DraftEditor
          key={`${kind}-${id}-${revision}`}
          kind={kind}
          existing={{
            id,
            detail: editableDetail,
            onRefresh: refresh,
            onStatusChanged: statusChanged,
            onDeleted: deleted,
          }}
          onSaved={saved}
        />
      )}
      {!id && <DraftEditor key={kind} kind={kind} onSaved={saved} />}
    </div>
  );
}

import { isForbiddenError, isUnauthorizedError } from "@student-union/api-client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Card, Skeleton, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { contentDetailOptions, contentKey } from "../api/queries";
import { type ContentKind, contentLabels, listPath } from "../schemas/kinds";
import { DraftEditor } from "./draft-editor";

interface Props {
  kind: ContentKind;
  id?: string;
}

export function ContentEditPage({ kind, id }: Props): ReactElement {
  const detail = useQuery(contentDetailOptions(kind, id ?? ""));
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

  return (
    <div className="grid min-w-0 gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Title level={3} className="m-0!">
          {id ? "编辑" : "新建"}
          {contentLabels[kind]}
        </Typography.Title>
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
      {id &&
        detail.data &&
        !isForbiddenError(detail.error) &&
        !isUnauthorizedError(detail.error) && (
          <DraftEditor
            key={`${kind}-${id}-${revision}`}
            kind={kind}
            existing={{ id, detail: detail.data }}
            onRefresh={() => void refresh()}
            onSaved={saved}
          />
        )}
      {!id && <DraftEditor key={kind} kind={kind} onSaved={saved} />}
    </div>
  );
}

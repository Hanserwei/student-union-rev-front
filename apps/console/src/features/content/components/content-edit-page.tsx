import { isForbiddenError, isUnauthorizedError } from "@student-union/api-client";
import { Skeleton } from "@student-union/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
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
  const detail = useQuery(contentDetailOptions(kind, id ?? "")),
    client = useQueryClient(),
    navigate = useNavigate();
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
        <h1 className="text-xl font-semibold tracking-tight">
          {id ? "编辑" : "新建"}
          {contentLabels[kind]}
        </h1>
        <Link
          className="inline-flex min-h-11 items-center text-sm text-primary underline md:min-h-0"
          to={listPath(kind)}
          search={{}}
        >
          返回列表
        </Link>
      </header>
      {id && detail.isError && (
        <ProblemNotice error={detail.error} onRetry={() => void refresh()} />
      )}
      {id && detail.isPending && <Skeleton className="h-64" />}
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

import { type components, isConflictError } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import { useMutation } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { changeListing } from "../api/update";
import { availability, availabilityLabels } from "../schemas/search";
import { OperationForm } from "./operation-form";

type Schema = components["schemas"];
export interface OperationProps {
  listingId: string;
  detail: Schema["AdminListingDetail"];
  cityCode: string;
  onChanged: (r: Pick<Schema["ListingChangeResult"], "version">) => Promise<void>;
  refresh: () => void;
}
export function ListingOperations({
  listingId,
  detail: latest,
  cityCode,
  onChanged,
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
    <div className="grid gap-3 lg:grid-cols-2">
      <section className="grid content-start gap-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-semibold">营业与发布</h2>
        <div className="flex flex-wrap gap-2">
          {availability.options.map((status) => (
            <Button
              key={status}
              variant={detail.availabilityStatus === status ? "default" : "outline"}
              disabled={busy || status === detail.availabilityStatus}
              onClick={() => mutation.mutate({ type: "availability", status })}
            >
              {availabilityLabels[status]}
            </Button>
          ))}
        </div>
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
              variant="outline"
              disabled={busy || detail.complianceStatus !== "VERIFIED"}
              onClick={() => mutation.mutate({ type: "publish" })}
            >
              发布档案
            </Button>
          )}
        </div>
        {detail.complianceStatus !== "VERIFIED" && (
          <p className="text-sm text-muted-foreground">完成合规核验后可发布。</p>
        )}
      </section>
      <section className="grid content-start gap-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-semibold">档案改号</h2>
        <p className="text-sm text-warning">改号将使原合规核验结论失效，需重新核验。</p>
        <OperationForm
          field="newDisplayCode"
          label="新档案编号"
          action="确认改号"
          refresh={refresh}
          run={(code) => run({ type: "rename", code })}
        />
      </section>
      <section className="grid gap-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-semibold">历史别名</h2>
        {detail.aliases?.length ? (
          <ul>
            {detail.aliases.map((code) => (
              <li key={code} className="flex items-center justify-between gap-2">
                <span className="font-mono">{code}</span>
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => mutation.mutate({ type: "alias-delete", code })}
                >
                  移除 {code}
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">暂无历史别名。</p>
        )}
        <OperationForm
          label="历史编号"
          field="aliasCode"
          action="添加别名"
          refresh={refresh}
          run={(code) => run({ type: "alias-add", code })}
        />
      </section>
      <ProblemNotice error={mutation.error} onRetry={refresh} />
    </div>
  );
}

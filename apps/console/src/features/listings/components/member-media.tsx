import { isConflictError } from "@student-union/api-client";
import { Button, FieldError, Input } from "@student-union/ui";
import { useMutation } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import { z } from "zod";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { errorText } from "../../../lib/forms/field-errors";
import { position } from "../../../lib/forms/position";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { ProblemNotice } from "../../../lib/problem-notice";
import { deleteShot, imageAccept, mediaAccept, mediaError, uploadShot } from "../api/real-shots";
import type { OperationProps } from "./listing-operations";

type UploadValues = { file: File | null; thumbnail: File | null; sortOrder: string };
export function MemberMedia({
  listingId,
  detail: latest,
  cityCode,
  onChanged,
  refresh,
}: OperationProps): ReactElement {
  // 操作表单和理由弹窗绑定打开时的档案快照，后台刷新不能推进待提交的版本。
  const [detail] = useState(latest);
  const del = useMutation({
    mutationFn: async (id: string) =>
      await onChanged(await deleteShot(listingId, cityCode, detail.version, id)),
  });
  const { submit, error } = useEditorSave(async (v: UploadValues) => {
    if (!v.file) throw new Error("请选择原件。");
    await onChanged(
      await uploadShot(
        listingId,
        cityCode,
        detail.version,
        v.file,
        v.thumbnail,
        Number(v.sortOrder),
      ),
    );
  });
  const form = useEditorForm({
    defaultValues: { file: null, thumbnail: null, sortOrder: "0" } as UploadValues,
    validators: {
      onSubmit: z.object({
        file: z
          .custom<File | null>()
          .refine((f) => Boolean(f), "请选择原件")
          .superRefine((f, ctx) => {
            const issue = f && mediaError(f);
            if (issue) ctx.addIssue({ code: "custom", message: issue });
          }),
        thumbnail: z.custom<File | null>().superRefine((f, ctx) => {
          const issue = f && mediaError(f, true);
          if (issue) ctx.addIssue({ code: "custom", message: issue });
        }),
        sortOrder: position,
      }),
    },
    onSubmit: submit,
  });
  return (
    <section className="grid gap-4 rounded-xl border border-border bg-card p-4">
      <h2 className="font-semibold">会员实拍管理</h2>
      <p className="text-sm text-warning">增删实拍将使已有核验结论失效，请重新核验。</p>
      <ul className="divide-y divide-border">
        {(detail.memberMedia ?? []).map((m) => (
          <li className="flex flex-wrap items-center justify-between gap-2 py-1 text-sm" key={m.id}>
            <span>
              {m.mediaType === "VIDEO" ? "视频" : "图片"} · 排序 {m.sortOrder} ·{" "}
              {m.hasThumbnail ? "有缩略图" : "无缩略图"}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={del.isPending || isConflictError(del.error)}
              onClick={() => {
                if (m.id) del.mutate(m.id);
              }}
            >
              删除实拍
            </Button>
          </li>
        ))}
      </ul>
      {!detail.memberMedia?.length && <p className="text-muted-foreground">此档案暂无会员实拍。</p>}
      <ProblemNotice error={del.error} onRetry={refresh} />
      <form
        className="grid gap-3 sm:grid-cols-2"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.state.isSubmitting && !isConflictError(error)) void form.handleSubmit();
        }}
      >
        {(["file", "thumbnail"] as const).map((name) => (
          <form.Field key={name} name={name}>
            {(f) => (
              <label htmlFor={`shot-${name}`} className="grid gap-1 text-sm">
                {name === "file"
                  ? "实拍原件（图片 ≤ 10 MB，视频 ≤ 50 MB）"
                  : "缩略图（可选，≤ 10 MB）"}
                <Input
                  id={`shot-${name}`}
                  type="file"
                  accept={name === "file" ? mediaAccept : imageAccept}
                  onChange={(e) => f.handleChange(e.target.files?.[0] ?? null)}
                />
                <FieldError>{errorText(f.state.meta.errors)}</FieldError>
              </label>
            )}
          </form.Field>
        ))}
        <form.AppField name="sortOrder">
          {(f) => <f.TextControl label="实拍排序" type="number" />}
        </form.AppField>
        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(busy) => (
            <Button
              className="self-end justify-self-start"
              disabled={busy || isConflictError(error)}
              type="submit"
            >
              上传会员实拍
            </Button>
          )}
        </form.Subscribe>
      </form>
      <ProblemNotice error={error} onRetry={refresh} />
    </section>
  );
}

import { DeleteOutlined, OrderedListOutlined, UploadOutlined } from "@ant-design/icons";
import { isConflictError } from "@student-union/api-client";
import { useStore } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { Alert, App, Button, Card, Col, Empty, Form, Row, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { z } from "zod";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { errorText } from "../../../lib/forms/field-errors";
import { useEditorSave } from "../../../lib/forms/use-editor-save";
import { ProblemNotice } from "../../../lib/problem-notice";
import {
  deleteShot,
  imageAccept,
  mediaAccept,
  mediaError,
  reorderShots,
  uploadShot,
} from "../api/real-shots";
import type { OperationProps } from "./listing-operations";
import { MemberMediaOrder } from "./member-media-order";

type UploadValues = { file: File | null; thumbnail: File | null };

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

  const shots = detail.memberMedia ?? [];
  const identifiedShots = shots.filter((shot): shot is typeof shot & { id: string } =>
    Boolean(shot.id),
  );

  const del = useMutation({
    mutationFn: async (id: string) =>
      await onChanged(await deleteShot(listingId, cityCode, detail.version, id)),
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
  const { submit, error } = useEditorSave(async (v: UploadValues) => {
    if (!v.file) throw new Error("请选择原件。");
    await onChanged(await uploadShot(listingId, cityCode, detail.version, v.file, v.thumbnail));
  });
  const form = useEditorForm({
    defaultValues: { file: null, thumbnail: null } as UploadValues,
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
      }),
    },
    onSubmit: submit,
  });

  const uploading = useStore(form.store, (state) => state.isSubmitting);
  const reorderConflict = isConflictError(reorder.error);
  // 三种写操作共享档案版本；任一操作进行中或遇到版本冲突时，须等待写回或刷新详情。
  const locked =
    uploading ||
    del.isPending ||
    reorder.isPending ||
    reorderConflict ||
    isConflictError(del.error) ||
    isConflictError(error);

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
          <ul className="m-0 list-none divide-y divide-[var(--ant-color-border-secondary)] p-0">
            {shots.map((shot) => (
              <li
                className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                key={shot.id}
              >
                <Space wrap size="small">
                  <Tag variant="filled">{shot.mediaType === "VIDEO" ? "视频" : "图片"}</Tag>
                  <Typography.Text className="tabular-nums">排序 {shot.sortOrder}</Typography.Text>
                  <Tag variant="filled" color={shot.hasThumbnail ? "processing" : "default"}>
                    {shot.hasThumbnail ? "有缩略图" : "无缩略图"}
                  </Tag>
                </Space>
                <Button
                  size="small"
                  danger
                  autoInsertSpace={false}
                  icon={<DeleteOutlined aria-hidden="true" />}
                  disabled={locked || !shot.id}
                  onClick={() => {
                    if (shot.id) del.mutate(shot.id);
                  }}
                >
                  删除实拍
                </Button>
              </li>
            ))}
          </ul>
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
        <form
          className="grid gap-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!form.state.isSubmitting && !locked && !reordering) void form.handleSubmit();
          }}
        >
          <Row gutter={[12, 12]} align="bottom">
            {(["file", "thumbnail"] as const).map((name) => (
              <Col xs={24} sm={12} key={name}>
                <form.Field name={name}>
                  {(field) => {
                    const issue = errorText(field.state.meta.errors);
                    return (
                      <Form.Item
                        layout="vertical"
                        label={
                          name === "file"
                            ? "实拍原件（图片 ≤ 10 MB，视频 ≤ 50 MB）"
                            : "缩略图（可选，≤ 10 MB）"
                        }
                        htmlFor={`shot-${name}`}
                        className="mb-0!"
                        validateStatus={issue ? "error" : ""}
                        {...(issue ? { help: issue } : {})}
                      >
                        <input
                          id={`shot-${name}`}
                          type="file"
                          className="block w-full rounded-md border border-[var(--ant-color-border)] bg-[var(--ant-color-bg-container)] px-2.5 py-1.5 text-sm file:mr-3 file:rounded file:border-0 file:bg-[var(--ant-color-fill-tertiary)] file:px-2.5 file:py-1 file:text-xs"
                          accept={name === "file" ? mediaAccept : imageAccept}
                          onChange={(event) => field.handleChange(event.target.files?.[0] ?? null)}
                        />
                      </Form.Item>
                    );
                  }}
                </form.Field>
              </Col>
            ))}
            <Col xs={24}>
              <Button
                type="primary"
                htmlType="submit"
                autoInsertSpace={false}
                icon={<UploadOutlined aria-hidden="true" />}
                disabled={locked || reordering}
              >
                上传会员实拍
              </Button>
            </Col>
          </Row>
        </form>
        <ProblemNotice error={error} onRetry={refresh} />
      </div>
    </Card>
  );
}

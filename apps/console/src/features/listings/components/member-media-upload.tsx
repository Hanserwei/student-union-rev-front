import { UploadOutlined } from "@ant-design/icons";
import { ApiProblemError, isConflictError } from "@student-union/api-client";
import { useStore } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Col, Form, Row, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { z } from "zod";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { errorText } from "../../../lib/forms/field-errors";
import { ProblemNotice } from "../../../lib/problem-notice";
import { listingKey } from "../api/queries";
import { imageAccept, mediaAccept, mediaError, uploadShot } from "../api/real-shots";

type UploadValues = { files: File[]; thumbnail: File | null };

interface UploadProgress {
  current: number;
  total: number;
  fileName: string;
}

interface UploadQueueReport {
  total: number;
  succeeded: { name: string; version: number }[];
  failed: { name: string; detail: string };
  skipped: string[];
}

/** 会员实拍单文件/多文件串行上传表单入参。 */
export interface MemberMediaUploadProps {
  listingId: string;
  cityCode: string;
  initialVersion: number;
  locked: boolean;
  onBusyChange: (busy: boolean) => void;
  onLockedErrorChange: (lockedError: boolean) => void;
  onChanged: (result: { version: number }) => Promise<void>;
  onRefresh: () => void;
}

function describeFailure(failure: unknown): string {
  if (failure instanceof ApiProblemError) return failure.detail || failure.message;
  if (failure instanceof Error) return failure.message;
  return "上传失败，请刷新后重试。";
}

function validateFiles(files: File[]): string | undefined {
  if (files.length === 0) return "请选择原件";
  for (const file of files) {
    const issue = mediaError(file);
    if (issue) return files.length === 1 ? issue : `${file.name}：${issue}`;
  }
  return undefined;
}

/**
 * 会员实拍上传表单，支持单文件（可配缩略图）及多文件串行上传队列。
 *
 * Why: 后端每次上传会员实拍都会递增档案乐观锁版本，若并发上传多个文件会触发 409 CONFLICT；
 * 因此按单文件串行调用 `uploadShot`，并将上一次回执返回的 `version` 衔接给下一个文件。
 */
export function MemberMediaUpload({
  listingId,
  cityCode,
  initialVersion,
  locked,
  onBusyChange,
  onLockedErrorChange,
  onChanged,
  onRefresh,
}: MemberMediaUploadProps): ReactElement {
  const client = useQueryClient();
  const { message } = App.useApp();
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [report, setReport] = useState<UploadQueueReport | null>(null);
  const [error, setError] = useState<unknown>();

  const form = useEditorForm({
    defaultValues: { files: [], thumbnail: null } as UploadValues,
    validators: {
      onSubmit: z.object({
        files: z.custom<File[]>().superRefine((files, ctx) => {
          const issue = validateFiles(files);
          if (issue) ctx.addIssue({ code: "custom", message: issue });
        }),
        thumbnail: z.custom<File | null>().superRefine((file, ctx) => {
          const issue = file && mediaError(file, true);
          if (issue) ctx.addIssue({ code: "custom", message: issue });
        }),
      }),
    },
    onSubmit: async ({ value }) => {
      const { files, thumbnail } = value;
      if (files.length === 0) return;

      setError(undefined);
      setReport(null);
      onBusyChange(true);
      onLockedErrorChange(false);

      let currentVersion = initialVersion;
      const succeeded: { name: string; version: number }[] = [];
      const single = files.length === 1;

      try {
        for (let index = 0; index < files.length; index += 1) {
          const file = files[index];
          if (!file) continue;
          setProgress({ current: index + 1, total: files.length, fileName: file.name });
          try {
            const created = await uploadShot(
              listingId,
              cityCode,
              currentVersion,
              file,
              single ? thumbnail : null,
            );
            currentVersion = created.version;
            succeeded.push({ name: file.name, version: created.version });
          } catch (failure) {
            setError(failure);
            if (!single) {
              const skipped = files.slice(index + 1).map((item) => item.name);
              setReport({
                total: files.length,
                succeeded,
                failed: { name: file.name, detail: describeFailure(failure) },
                skipped,
              });
              // Why: 多文件上传中断时先在后台刷新详情查询，保留中断明细弹窗/卡片供人工核对，
              // 同时锁定其他写操作，待用户点击刷新后再用最新版本继续操作。
              onLockedErrorChange(true);
              await client.invalidateQueries({ queryKey: listingKey });
            } else if (isConflictError(failure)) {
              onLockedErrorChange(true);
            }
            return;
          }
        }

        if (!single) {
          message.success(`已上传 ${files.length} 个会员实拍`);
        }
        await onChanged({ version: currentVersion });
      } finally {
        setProgress(null);
        onBusyChange(false);
      }
    },
  });

  const selectedFiles = useStore(form.store, (state) => state.values.files);
  const uploading = useStore(form.store, (state) => state.isSubmitting);
  const multiMode = selectedFiles.length > 1;

  return (
    <div className="grid gap-3">
      <form
        className="grid gap-3"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!form.state.isSubmitting && !locked) void form.handleSubmit();
        }}
      >
        <Row gutter={[12, 12]} align="bottom">
          <Col xs={24} sm={12}>
            <form.Field name="files">
              {(field) => {
                const issue = errorText(field.state.meta.errors);
                return (
                  <Form.Item
                    layout="vertical"
                    label="实拍原件（支持多选，图片 ≤ 10 MB，视频 ≤ 50 MB）"
                    htmlFor="shot-file"
                    className="mb-0!"
                    validateStatus={issue ? "error" : ""}
                    {...(issue ? { help: issue } : {})}
                  >
                    <input
                      id="shot-file"
                      type="file"
                      multiple
                      disabled={locked || uploading}
                      className="block w-full rounded-md border border-[var(--ant-color-border)] bg-[var(--ant-color-bg-container)] px-2.5 py-1.5 text-sm file:mr-3 file:rounded file:border-0 file:bg-[var(--ant-color-fill-tertiary)] file:px-2.5 file:py-1 file:text-xs"
                      accept={mediaAccept}
                      onChange={(event) => {
                        const nextFiles = Array.from(event.target.files ?? []);
                        field.handleChange(nextFiles);
                        if (nextFiles.length > 1) {
                          form.setFieldValue("thumbnail", null);
                        }
                      }}
                    />
                  </Form.Item>
                );
              }}
            </form.Field>
          </Col>
          <Col xs={24} sm={12}>
            <form.Field name="thumbnail">
              {(field) => {
                const issue = errorText(field.state.meta.errors);
                return (
                  <Form.Item
                    layout="vertical"
                    label="缩略图（可选，≤ 10 MB）"
                    htmlFor="shot-thumbnail"
                    className="mb-0!"
                    validateStatus={issue ? "error" : ""}
                    help={
                      issue || (multiMode ? "多文件串行上传时不支持统一指定缩略图。" : undefined)
                    }
                  >
                    <input
                      id="shot-thumbnail"
                      type="file"
                      disabled={locked || uploading || multiMode}
                      className="block w-full rounded-md border border-[var(--ant-color-border)] bg-[var(--ant-color-bg-container)] px-2.5 py-1.5 text-sm file:mr-3 file:rounded file:border-0 file:bg-[var(--ant-color-fill-tertiary)] file:px-2.5 file:py-1 file:text-xs disabled:opacity-60"
                      accept={imageAccept}
                      onChange={(event) => field.handleChange(event.target.files?.[0] ?? null)}
                    />
                  </Form.Item>
                );
              }}
            </form.Field>
          </Col>
          <Col xs={24}>
            <Button
              type="primary"
              htmlType="submit"
              autoInsertSpace={false}
              icon={<UploadOutlined aria-hidden="true" />}
              disabled={locked || uploading}
            >
              {multiMode ? `上传会员实拍（${selectedFiles.length} 个）` : "上传会员实拍"}
            </Button>
          </Col>
        </Row>
      </form>
      {progress && (
        <Alert
          type="info"
          showIcon
          title={`正在上传第 ${progress.current} / ${progress.total} 个`}
          description={`当前文件：${progress.fileName}`}
        />
      )}
      {report && (
        <Alert
          type="warning"
          showIcon
          title={`多文件上传中断：已完成 ${report.succeeded.length} / ${report.total} 个`}
          action={
            <Button size="small" autoInsertSpace={false} onClick={onRefresh}>
              刷新最新详情
            </Button>
          }
          description={
            <div className="grid gap-1.5 text-xs">
              {report.succeeded.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <Tag variant="filled" color="success" className="m-0!">
                    已完成
                  </Tag>
                  <Typography.Text>
                    {report.succeeded.map((item) => item.name).join("、")}
                  </Typography.Text>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-1">
                <Tag variant="filled" color="error" className="m-0!">
                  失败
                </Tag>
                <Typography.Text>
                  {report.failed.name}（{report.failed.detail}）
                </Typography.Text>
              </div>
              {report.skipped.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <Tag variant="filled" className="m-0!">
                    未上传
                  </Tag>
                  <Typography.Text type="secondary">{report.skipped.join("、")}</Typography.Text>
                </div>
              )}
            </div>
          }
        />
      )}
      <ProblemNotice error={error} onRetry={onRefresh} />
    </div>
  );
}

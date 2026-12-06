import { PictureOutlined } from "@ant-design/icons";
import { Col, Row, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { errorText } from "../../../lib/forms/field-errors";
import { PublicMediaInput } from "../../../lib/forms/public-media-input";
import { PublicMediaThumbnail } from "../../../lib/forms/public-media-thumbnail";
import { PublicMediaUploadButton } from "../../../lib/forms/public-media-upload-button";
import { RepeatableItemCard } from "../../../lib/forms/repeatable-item-card";
import { RepeatableSection } from "../../../lib/forms/repeatable-section";
import { ProblemNotice } from "../../../lib/problem-notice";
import type { PublicMediaUploadResult } from "../../../lib/public-media-upload";
import type { DraftForm } from "./use-draft-form";

export function MediaFields({ form }: { form: DraftForm }): ReactElement {
  const [uploadError, setUploadError] = useState<unknown>();

  function applyUpload(
    key: string,
    address: "url" | "thumbnailUrl",
    result: PublicMediaUploadResult,
  ): void {
    // 上传期间可移除任意条目，回执必须按稳定标识定位当前字段。
    const index = form.state.values.media.findIndex((item) => item.key === key);
    if (index < 0) return;
    form.setFieldValue(`media[${index}].${address}`, result.url);
    if (address === "url") form.setFieldValue(`media[${index}].mediaType`, result.mediaType);
  }

  return (
    <form.Field name="media" mode="array">
      {(array) => {
        const issue = errorText(array.state.meta.errors);
        return (
          <RepeatableSection
            title="附加媒体"
            description="展示在内容详情页的附加图片或视频，可直接上传或填写 HTTPS 地址。"
            icon={<PictureOutlined aria-hidden="true" />}
            count={array.state.value.length}
            addLabel="添加媒体"
            headerActions={
              <PublicMediaUploadButton
                label="上传图片/视频"
                inputLabel="上传附加媒体文件"
                usage="CONTENT_COVER"
                variant="default"
                size="sm"
                onError={setUploadError}
                onUploaded={(result) => {
                  array.pushValue({
                    key: crypto.randomUUID(),
                    mediaType: result.mediaType,
                    url: result.url,
                    thumbnailUrl: result.thumbnailUrl ?? "",
                  });
                }}
              />
            }
            emptyText="尚未添加附加媒体。"
            onAdd={() =>
              array.pushValue({
                key: crypto.randomUUID(),
                mediaType: "IMAGE",
                url: "",
                thumbnailUrl: "",
              })
            }
            error={
              issue || uploadError ? (
                <div className="grid gap-2">
                  {issue && (
                    <Typography.Text type="danger" role="alert">
                      {issue}
                    </Typography.Text>
                  )}
                  {Boolean(uploadError) && <ProblemNotice error={uploadError} />}
                </div>
              ) : undefined
            }
          >
            {array.state.value.map((row, i) => (
              <form.Subscribe key={row.key} selector={(s) => s.values.media[i]}>
                {(current) => {
                  const entry = current ?? row;
                  return (
                    <RepeatableItemCard
                      index={i}
                      summary={entry.mediaType === "IMAGE" ? "附加图片" : "附加视频"}
                      badges={
                        <Tag variant="filled" className="m-0!">
                          {entry.mediaType === "IMAGE" ? "图片" : "视频"}
                        </Tag>
                      }
                      canMoveUp={i > 0}
                      canMoveDown={i < array.state.value.length - 1}
                      onMoveUp={() => array.swapValues(i, i - 1)}
                      onMoveDown={() => array.swapValues(i, i + 1)}
                      removeLabel={`移除媒体 ${i + 1}`}
                      onRemove={() => array.removeValue(i)}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                        <PublicMediaThumbnail
                          mediaType={entry.mediaType}
                          url={entry.url}
                          thumbnailUrl={entry.thumbnailUrl}
                          className="sm:mt-[30px]"
                        />
                        <Row gutter={[12, 12]} className="min-w-0 flex-1">
                          <Col xs={24} sm={8}>
                            <form.AppField name={`media[${i}].mediaType`}>
                              {(f) => (
                                <f.SelectControl
                                  label={`媒体类型 ${i + 1}`}
                                  options={[
                                    { value: "IMAGE", label: "图片" },
                                    { value: "VIDEO", label: "视频" },
                                  ]}
                                />
                              )}
                            </form.AppField>
                          </Col>
                          <Col xs={24} sm={16}>
                            <form.Field name={`media[${i}].url`}>
                              {(f) => (
                                <PublicMediaInput
                                  label={`媒体地址 ${i + 1}`}
                                  name={f.name}
                                  value={f.state.value}
                                  errors={f.state.meta.errors}
                                  usage="CONTENT_COVER"
                                  preview={false}
                                  uploadLabel="上传文件"
                                  uploadInputLabel={`上传第 ${i + 1} 项附加媒体`}
                                  placeholder="https://... 或点击右侧上传图片/视频"
                                  onBlur={f.handleBlur}
                                  onChange={f.handleChange}
                                  onUploaded={(result) => applyUpload(row.key, "url", result)}
                                />
                              )}
                            </form.Field>
                          </Col>
                          <Col xs={24}>
                            <form.Field name={`media[${i}].thumbnailUrl`}>
                              {(f) => (
                                <PublicMediaInput
                                  label={`媒体缩略图 ${i + 1}（可选）`}
                                  name={f.name}
                                  value={f.state.value}
                                  errors={f.state.meta.errors}
                                  usage="CONTENT_COVER"
                                  mediaType="IMAGE"
                                  preview={false}
                                  uploadLabel="上传缩略图"
                                  uploadInputLabel={`上传第 ${i + 1} 项附加媒体缩略图`}
                                  placeholder="选填，视频建议上传或填写封面图片地址"
                                  onBlur={f.handleBlur}
                                  onChange={f.handleChange}
                                  onUploaded={(result) =>
                                    applyUpload(row.key, "thumbnailUrl", result)
                                  }
                                />
                              )}
                            </form.Field>
                          </Col>
                        </Row>
                      </div>
                    </RepeatableItemCard>
                  );
                }}
              </form.Subscribe>
            ))}
          </RepeatableSection>
        );
      }}
    </form.Field>
  );
}

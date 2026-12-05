import { safePublicMediaUrl } from "@student-union/domain";
import { Badge } from "@student-union/ui";
import { useStore } from "@tanstack/react-form";
import { Image as ImageIcon } from "lucide-react";
import { type ReactElement, useState } from "react";
import { position } from "../../../lib/forms/position";
import { PublicMediaInput } from "../../../lib/forms/public-media-input";
import { PublicMediaThumbnail } from "../../../lib/forms/public-media-thumbnail";
import { PublicMediaUploadButton } from "../../../lib/forms/public-media-upload-button";
import { RepeatableItemCard } from "../../../lib/forms/repeatable-item-card";
import { RepeatableSection } from "../../../lib/forms/repeatable-section";
import { ProblemNotice } from "../../../lib/problem-notice";
import type { PublicMediaUploadResult } from "../../../lib/public-media-upload";
import { type ListingValues, mediaTypes } from "../schemas/profile";
import { moveListingRow, nextListingRowOrder } from "./listing-row-order";
import type { ListingForm } from "./use-listing-form";

const mediaTypeOptions = mediaTypes.options.map((value) => ({
  value,
  label: value === "IMAGE" ? "图片" : "视频",
}));

function coverEntryKey(items: ListingValues["publicMedia"]): string | undefined {
  let firstOrder = Infinity;
  let key: string | undefined;
  for (const item of items) {
    const cover = item.thumbnailUrl || (item.mediaType === "IMAGE" ? item.url : "");
    if (!safePublicMediaUrl(cover) || !position.safeParse(item.sortOrder).success) continue;
    const order = Number(item.sortOrder);
    if (order < firstOrder) {
      firstOrder = order;
      key = item.key;
    } else if (order === firstOrder) {
      // 保存时服务端重新分配媒体 ID，同排序值不能预测谁会成为封面。
      key = undefined;
    }
  }
  return key;
}

function applyMediaUpload(
  form: ListingForm,
  key: string,
  field: "url" | "thumbnailUrl",
  result: PublicMediaUploadResult,
): void {
  // 上传期间允许移动和移除条目，回执须匹配原条目而非上传时的索引。
  const index = form.state.values.publicMedia.findIndex((item) => item.key === key);
  if (index < 0) return;
  form.setFieldValue(`publicMedia[${index}].${field}`, result.url);
  if (field === "url") {
    form.setFieldValue(`publicMedia[${index}].mediaType`, result.mediaType);
  }
}

export function PublicMediaSection({ form }: { form: ListingForm }): ReactElement {
  const [uploadError, setUploadError] = useState<unknown>();
  const coverKey = useStore(form.store, (state) => coverEntryKey(state.values.publicMedia));

  return (
    <form.Field name="publicMedia" mode="array">
      {(a) => (
        <RepeatableSection
          title="公开媒体"
          description="可上传图片（≤ 10MB）或视频（≤ 50MB），也可填写 HTTPS 链接。按排序取第一张图片或视频缩略图作为封面。"
          icon={<ImageIcon className="size-4" />}
          count={a.state.value.length}
          addLabel="手动添加链接"
          headerActions={
            <PublicMediaUploadButton
              label="上传图片/视频"
              inputLabel="上传公开媒体文件"
              usage="LISTING_PUBLIC"
              variant="default"
              size="sm"
              onError={setUploadError}
              onUploaded={(result) => {
                setUploadError(undefined);
                a.pushValue({
                  key: crypto.randomUUID(),
                  mediaType: result.mediaType,
                  url: result.url,
                  thumbnailUrl: result.thumbnailUrl ?? "",
                  sortOrder: nextListingRowOrder(form.state.values.publicMedia),
                });
              }}
            />
          }
          emptyText="尚未配置公开媒体，车库列表将显示默认占位图。"
          onAdd={() =>
            a.pushValue({
              key: crypto.randomUUID(),
              mediaType: "IMAGE",
              url: "",
              thumbnailUrl: "",
              sortOrder: nextListingRowOrder(form.state.values.publicMedia),
            })
          }
          error={Boolean(uploadError) && <ProblemNotice error={uploadError} />}
        >
          {a.state.value.map((item, i) => (
            <form.Subscribe key={item.key} selector={(s) => s.values.publicMedia[i]}>
              {(current) => {
                const entry = current ?? item;
                return (
                  <RepeatableItemCard
                    index={i}
                    summary={entry.mediaType === "IMAGE" ? "公开图片" : "公开视频"}
                    badges={
                      <>
                        {item.key === coverKey && <Badge variant="info">封面首图</Badge>}
                        <Badge variant="secondary">
                          {entry.mediaType === "IMAGE" ? "图片" : "视频"}
                        </Badge>
                      </>
                    }
                    removeLabel="移除媒体"
                    onRemove={() => a.removeValue(i)}
                    canMoveUp={i > 0}
                    canMoveDown={i < a.state.value.length - 1}
                    onMoveUp={() => moveListingRow(a, i, i - 1)}
                    onMoveDown={() => moveListingRow(a, i, i + 1)}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                      <PublicMediaThumbnail
                        mediaType={entry.mediaType}
                        url={entry.url}
                        thumbnailUrl={entry.thumbnailUrl}
                      />
                      <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-3">
                        <form.AppField name={`publicMedia[${i}].mediaType`}>
                          {(f) => <f.SelectControl label="媒体类型" options={mediaTypeOptions} />}
                        </form.AppField>
                        <form.Field name={`publicMedia[${i}].url`}>
                          {(f) => (
                            <PublicMediaInput
                              className="sm:col-span-2"
                              label="媒体链接"
                              name={f.name}
                              value={f.state.value}
                              errors={f.state.meta.errors}
                              usage="LISTING_PUBLIC"
                              uploadLabel="上传文件"
                              uploadInputLabel={`上传第 ${i + 1} 项公开媒体`}
                              placeholder="https://... 或点击右侧上传图片/视频"
                              onBlur={f.handleBlur}
                              onChange={f.handleChange}
                              onUploaded={(result) =>
                                applyMediaUpload(form, item.key, "url", result)
                              }
                            />
                          )}
                        </form.Field>
                        <form.AppField name={`publicMedia[${i}].sortOrder`}>
                          {(f) => <f.TextControl label="排序" type="number" placeholder="0" />}
                        </form.AppField>
                        <form.Field name={`publicMedia[${i}].thumbnailUrl`}>
                          {(f) => (
                            <PublicMediaInput
                              className="sm:col-span-2"
                              label="缩略图链接"
                              name={f.name}
                              value={f.state.value}
                              errors={f.state.meta.errors}
                              usage="LISTING_PUBLIC"
                              mediaType="IMAGE"
                              uploadLabel="上传缩略图"
                              uploadInputLabel={`上传第 ${i + 1} 项缩略图`}
                              placeholder={
                                entry.mediaType === "VIDEO"
                                  ? "建议上传或填写视频封面图片地址"
                                  : "选填，留空则沿用媒体链接"
                              }
                              onBlur={f.handleBlur}
                              onChange={f.handleChange}
                              onUploaded={(result) =>
                                applyMediaUpload(form, item.key, "thumbnailUrl", result)
                              }
                            />
                          )}
                        </form.Field>
                      </div>
                    </div>
                  </RepeatableItemCard>
                );
              }}
            </form.Subscribe>
          ))}
        </RepeatableSection>
      )}
    </form.Field>
  );
}

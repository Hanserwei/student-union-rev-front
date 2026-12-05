import type { components } from "@student-union/api-client";
import { Button, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { ProtectedMediaPreview } from "../../../lib/protected-media-preview";

interface ShotsProps {
  city: string;
  listingId: string;
  media: readonly components["schemas"]["MemberMediaDescriptor"][];
}

export function MemberShots({ city, listingId, media }: ShotsProps): ReactElement {
  const [selection, setSelection] = useState<{ id: string; variant: "thumbnail" | "original" }>();
  const sorted = media.toSorted((a, b) => a.sortOrder - b.sortOrder);

  return (
    <section className="grid gap-2">
      <Typography.Title level={5} className="m-0!">
        会员实拍
      </Typography.Title>
      {sorted.length === 0 && <Typography.Text type="secondary">未上传会员实拍</Typography.Text>}
      {sorted.map((item, index) => {
        const id = item.id;
        return (
          <Space wrap size="small" className="text-sm" key={id ?? item.sortOrder}>
            <span>实拍 {index + 1}</span>
            <Tag variant="filled">{item.mediaType === "VIDEO" ? "视频" : "图片"}</Tag>
            {id && (
              <>
                <Button
                  size="small"
                  autoInsertSpace={false}
                  onClick={() => setSelection({ id, variant: "original" })}
                >
                  查看原件
                </Button>
                {item.hasThumbnail && (
                  <Button
                    size="small"
                    type="text"
                    autoInsertSpace={false}
                    onClick={() => setSelection({ id, variant: "thumbnail" })}
                  >
                    查看缩略图
                  </Button>
                )}
              </>
            )}
          </Space>
        );
      })}
      {selection && (
        <div className="grid gap-2">
          <ProtectedMediaPreview
            city={city}
            source={{ kind: "shot", listingId, mediaId: selection.id, variant: selection.variant }}
            cityPath={selection.variant === "original"}
            title={selection.variant === "original" ? "会员实拍原件" : "会员实拍缩略图"}
          />
          <div>
            <Button type="text" autoInsertSpace={false} onClick={() => setSelection(undefined)}>
              关闭预览
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

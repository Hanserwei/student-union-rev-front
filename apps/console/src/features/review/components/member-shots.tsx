import type { components } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import { type ReactElement, useState } from "react";
import { ProtectedMediaPreview } from "../../../lib/protected-media-preview";

interface ShotsProps {
  city: string;
  listingId: string;
  media: readonly components["schemas"]["MemberMediaDescriptor"][];
}
export function MemberShots({ city, listingId, media }: ShotsProps): ReactElement {
  const [selection, setSelection] = useState<{ id: string; variant: "thumbnail" | "original" }>();
  return (
    <section className="grid gap-2">
      <h3 className="font-semibold">会员实拍</h3>
      {media.length === 0 && <p className="text-sm text-muted-foreground">未上传会员实拍</p>}
      {media
        .toSorted((a, b) => a.sortOrder - b.sortOrder)
        .map((item, i) => {
          const id = item.id;
          return (
            <div className="flex flex-wrap items-center gap-2 text-sm" key={id ?? item.sortOrder}>
              <span>
                实拍 {i + 1} · {item.mediaType === "VIDEO" ? "视频" : "图片"}
              </span>
              {id && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelection({ id, variant: "original" })}
                  >
                    查看原件
                  </Button>
                  {item.hasThumbnail && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelection({ id, variant: "thumbnail" })}
                    >
                      查看缩略图
                    </Button>
                  )}
                </>
              )}
            </div>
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
          <Button variant="ghost" onClick={() => setSelection(undefined)}>
            关闭预览
          </Button>
        </div>
      )}
    </section>
  );
}

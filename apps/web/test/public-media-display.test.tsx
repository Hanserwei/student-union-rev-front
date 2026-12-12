import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CoverImage } from "../src/lib/cover-image";
import { galleryItems } from "../src/lib/media/gallery-items";

const sampleUuid = "12345678-90ab-4cde-8f12-34567890abcd";
const localCover = `/api/v1/public/media/listing-public/2026/12/${sampleUuid}.webp`;
const localVideo = `/api/v1/public/media/content-cover/2026/12/${sampleUuid}.mp4`;
const localPoster = `/api/v1/public/media/content-cover/2026/12/${sampleUuid}.jpg`;

describe("C 端公开媒体同源路径展示", () => {
  it("CoverImage 应渲染后端本地模式返回的同源公开媒体路径", () => {
    const { container } = render(<CoverImage src={localCover} className="size-16" />);

    const image = container.querySelector("img");
    expect(image?.getAttribute("src")).toBe(localCover);
  });

  it("封面收到视频地址时直接使用占位图，避免加载破损图片", () => {
    const { container } = render(<CoverImage src={localVideo} className="size-16" />);

    expect(container.querySelector("img")).toBeNull();
  });

  it("CoverImage 应拒绝非公开媒体白名单的相对路径并回退为占位图标", () => {
    const { container } = render(
      <CoverImage src="/api/v1/review/reports/1/evidences/2/content" className="size-16" />,
    );

    expect(container.querySelector("img")).toBeNull();
  });

  it("公开图集应保留同源公开图片、视频及其缩略图，同时过滤非法相对路径", () => {
    const items = galleryItems(
      [
        { mediaType: "IMAGE", url: localCover, thumbnailUrl: null, sortOrder: 0 },
        { mediaType: "VIDEO", url: localVideo, thumbnailUrl: localPoster, sortOrder: 1 },
        {
          mediaType: "IMAGE",
          url: "/api/v1/cities/cd/listings/CD-1/real-shots/1/original",
          thumbnailUrl: null,
          sortOrder: 2,
        },
      ],
      "public",
    );

    expect(items).toEqual([
      { src: localCover, thumbnail: undefined, video: false },
      { src: localVideo, thumbnail: localPoster, video: true },
    ]);
  });
});

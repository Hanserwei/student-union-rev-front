import { describe, expect, it } from "vitest";
import { safePublicMediaUrl } from "./public-media-url";

const sampleUuid = "12345678-90ab-4cde-8f12-34567890abcd";

describe("公开媒体地址校验", () => {
  it.each([
    `/api/v1/public/media/listing-public/2026/12/${sampleUuid}.webp`,
    `/api/v1/public/media/content-cover/2026/01/${sampleUuid}.jpg`,
    `/api/v1/public/media/collection-cover/2026/06/${sampleUuid}.png`,
    `/api/v1/public/media/activity-cover/2026/09/${sampleUuid}.gif`,
    `/api/v1/public/media/auction-cover/2026/11/${sampleUuid}.mp4`,
    `/api/v1/public/media/listing-public/2026/05/${sampleUuid}.webm`,
  ])("应接受后端本地模式签发的同源公开媒体路径：%s", (path) => {
    expect(safePublicMediaUrl(path)).toBe(path);
  });

  it("应保留合法的无凭据绝对 HTTPS 公开地址", () => {
    const url = "https://cdn.example.org/public/cover%20image.webp?v=1";

    expect(safePublicMediaUrl(url)).toBe(url);
  });

  it.each([
    "",
    "   ",
    "http://cdn.example.org/cover.webp",
    "https://user:pass@cdn.example.org/cover.webp",
    "https://cdn.\nexample.org/cover.webp",
    "https://cdn.example.org/cover image.webp",
    "https://cdn.example.org/cover%2.webp",
    "//cdn.example.org/cover.webp",
    "javascript:alert(1)",
    "/api/v1/public/media/unknown-usage/2026/12/12345678-90ab-4cde-8f12-34567890abcd.webp",
    `/api/v1/public/media/listing-public/2026/13/${sampleUuid}.webp`,
    `/api/v1/public/media/listing-public/2026/12/${sampleUuid}.svg`,
    `/api/v1/public/media/listing-public/2026/12/${sampleUuid}.webp?download=1`,
    `/api/v1/public/media/listing-public/2026/12/${sampleUuid}.webp#frag`,
    `/api/v1/public/media/listing-public/2026/12/${sampleUuid}.webp\n`,
    `/api/v1/public/media/listing-public/2026/12/../${sampleUuid}.webp`,
    "/api/v1/review/reports/1/evidences/2/content",
    `/api/v1/public/avatars/${sampleUuid}`,
  ])("应拒绝不合规或越权的媒体地址：%s", (invalid) => {
    expect(safePublicMediaUrl(invalid)).toBeUndefined();
  });
});

import { createReviewClient, type paths } from "@student-union/api-client";

type ShotPath =
  paths["/api/v1/review/listings/{listingId}/real-shots/{mediaId}/{variant}"]["get"]["parameters"]["path"];
type EvidencePath =
  paths["/api/v1/review/reports/{reportId}/evidences/{assetId}/content"]["get"]["parameters"]["path"];
export type ProtectedSource = ({ kind: "shot" } & ShotPath) | ({ kind: "evidence" } & EvidencePath);

export async function readProtectedMedia(
  cityCode: string,
  source: ProtectedSource,
  cityPath: boolean,
  signal: AbortSignal,
): Promise<Blob> {
  const client = createReviewClient({ getCityCode: () => cityCode }).fetch;
  // 审核材料只在本次预览中存在。浏览器 HTTP 缓存与 Query 缓存均不得保留二进制正文。
  const options = { cache: "no-store", credentials: "include", parseAs: "blob", signal } as const;
  if (source.kind === "evidence") {
    const path = { reportId: source.reportId, assetId: source.assetId, cityCode };
    const { data } = cityPath
      ? await client.GET(
          "/api/v1/review/cities/{cityCode}/reports/{reportId}/evidences/{assetId}/content",
          { ...options, params: { path } },
        )
      : await client.GET("/api/v1/review/reports/{reportId}/evidences/{assetId}/content", {
          ...options,
          params: { path },
        });
    if (data?.type !== "image/png") throw new Error("凭证未返回可预览的 PNG 图片。");
    return data;
  }
  const path = {
    listingId: source.listingId,
    mediaId: source.mediaId,
    variant: source.variant,
    cityCode,
  };
  const { data } = cityPath
    ? await client.GET(
        "/api/v1/review/cities/{cityCode}/listings/{listingId}/real-shots/{mediaId}/{variant}",
        { ...options, params: { path } },
      )
    : await client.GET("/api/v1/review/listings/{listingId}/real-shots/{mediaId}/{variant}", {
        ...options,
        params: { path },
      });
  if (
    !data ||
    !["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm"].includes(
      data.type,
    )
  )
    throw new Error("服务器返回的实拍格式无法预览。");
  return data;
}

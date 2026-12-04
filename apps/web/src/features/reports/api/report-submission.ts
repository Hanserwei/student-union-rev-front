import { type components, createWebClient } from "@student-union/api-client";

type Schema = components["schemas"];

export async function uploadEvidence(
  city: string | undefined,
  file: File,
  signal: AbortSignal,
): Promise<Schema["ReviewEvidenceClaim"]> {
  const client = createWebClient({ getCityCode: () => city });
  const { data } = await client.fetch.POST("/api/v1/public/media/review-evidences", {
    signal,
    body: { file: file.name },
    // OpenAPI 将 binary 表示为 string；只传输原始 File，由浏览器生成 multipart boundary。
    bodySerializer: () => {
      const parts = new FormData();
      parts.append("file", file);
      return parts;
    },
  });
  if (!data?.assetId || !data.claimToken) throw new Error("未取得凭证上传回执，请重试。");
  return { assetId: data.assetId, claimToken: data.claimToken };
}

export async function submitReport(
  city: string | undefined,
  displayCode: string,
  body: Schema["SubmitReportRequest"],
): Promise<Schema["SubmissionReceipt"]> {
  const client = createWebClient({ getCityCode: () => city });
  const { data } = await client.fetch.POST("/api/v1/public/listings/{displayCode}/reports", {
    params: { path: { displayCode } },
    body,
  });
  if (!data) throw new Error("未取得投稿回执，请先检查投稿记录。");
  return data;
}

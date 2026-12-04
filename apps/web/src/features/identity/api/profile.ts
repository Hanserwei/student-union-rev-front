import { createWebClient } from "@student-union/api-client";
import { currentCityCode } from "../../../lib/city";

export async function updateDisplayName(displayName: string): Promise<void> {
  const client = createWebClient({ getCityCode: currentCityCode });
  await client.fetch.PATCH("/api/v1/me/display-name", { body: { displayName } });
}

export async function updateAvatar(source: File | "telegram"): Promise<void> {
  const client = createWebClient({ getCityCode: currentCityCode });
  if (source === "telegram") {
    await client.fetch.POST("/api/v1/me/avatar/telegram");
    return;
  }
  // OpenAPI binary 字段映射为 string；实际传入原文件，由浏览器生成 multipart 边界。
  await client.fetch.PUT("/api/v1/me/avatar", {
    body: { file: source.name },
    bodySerializer: () => {
      const body = new FormData();
      body.append("file", source);
      return body;
    },
  });
}

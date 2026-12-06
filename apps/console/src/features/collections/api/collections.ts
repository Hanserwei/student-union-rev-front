import type { components, paths } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";

type Schema = components["schemas"];
type Filters = NonNullable<paths["/api/v1/admin/collections"]["get"]["parameters"]["query"]>;
export const collectionKey = ["console", "admin", "collections"] as const;
export function collectionOptions(filters: Filters) {
  return queryOptions({
    queryKey: [...collectionKey, "queue", filters],
    queryFn: async ({ signal }) =>
      (
        await adminClient.fetch.GET("/api/v1/admin/collections", {
          params: { query: filters },
          signal,
        })
      ).data ?? {},
  });
}
export function collectionDetailOptions(collectionId: string) {
  return queryOptions({
    queryKey: [...collectionKey, "detail", collectionId],
    queryFn: async ({ signal }) => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/collections/{collectionId}", {
        params: { path: { collectionId } },
        signal,
      });
      if (!data) throw new Error("无法读取专区。");
      return { ...data, id: collectionId };
    },
  });
}
export async function saveCollection(
  body: Schema["CreateCollectionRequest"],
  existing?: { id: string; version: number },
): Promise<Schema["AdminCollectionDetail"]> {
  const result = existing
    ? await adminClient.fetch.PUT("/api/v1/admin/collections/{collectionId}", {
        params: { path: { collectionId: existing.id } },
        body: { ...body, expectedVersion: existing.version },
      })
    : await adminClient.fetch.POST("/api/v1/admin/collections", { body });
  if (!result.data) throw new Error("未收到保存回执，请刷新专区。");
  return result.data;
}
export async function publishCollection(
  collectionId: string,
  body: Schema["CollectionVersionRequest"],
  published: boolean,
): Promise<Schema["AdminCollectionDetail"]> {
  const path = published
    ? "/api/v1/admin/collections/{collectionId}/publish"
    : "/api/v1/admin/collections/{collectionId}/unpublish";
  const { data } = await adminClient.fetch.POST(path, { params: { path: { collectionId } }, body });
  if (!data) throw new Error("未收到发布状态，请刷新专区。");
  return { ...data, id: collectionId };
}
export async function deleteCollection(
  collectionId: string,
  cityCode: string,
  expectedVersion: number,
  reason: string,
): Promise<void> {
  await adminClient.fetch.DELETE("/api/v1/admin/collections/{collectionId}", {
    params: { path: { collectionId } },
    body: { cityCode: cityCode || null, expectedVersion, reason },
  });
}

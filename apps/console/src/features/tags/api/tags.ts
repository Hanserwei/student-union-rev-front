import type { components } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";

export type Tag = components["schemas"]["TagAdminView"];
export type TagGroup = components["schemas"]["TagGroupAdminView"];

export function tagGroupOptions() {
  return queryOptions({
    queryKey: ["console", "admin", "tag-groups"],
    queryFn: async ({ signal }): Promise<TagGroup[]> => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/tag-groups", { signal });
      return data ?? [];
    },
  });
}
export async function saveGroup(
  body: components["schemas"]["TagGroupFields"],
  group?: TagGroup,
): Promise<void> {
  if (!group) {
    await adminClient.fetch.POST("/api/v1/admin/tag-groups", { body });
    return;
  }
  if (!group.id) throw new Error("缺少标签组标识。");
  await adminClient.fetch.PUT("/api/v1/admin/tag-groups/{groupId}", {
    params: { path: { groupId: group.id } },
    body: { ...body, expectedVersion: group.version },
  });
}
export async function saveTag(body: components["schemas"]["TagFields"], tag?: Tag): Promise<void> {
  if (!tag) {
    await adminClient.fetch.POST("/api/v1/admin/tags", { body });
    return;
  }
  if (!tag.id) throw new Error("缺少标签标识。");
  await adminClient.fetch.PUT("/api/v1/admin/tags/{tagId}", {
    params: { path: { tagId: tag.id } },
    body: { ...body, expectedVersion: tag.version },
  });
}
export async function deleteTagGroup(group: TagGroup, reason: string): Promise<void> {
  if (!group.id) throw new Error("缺少标签组标识。");
  await adminClient.fetch.DELETE("/api/v1/admin/tag-groups/{groupId}", {
    params: { path: { groupId: group.id } },
    body: { expectedVersion: group.version, reason },
  });
}
export async function deleteTag(tag: Tag, reason: string): Promise<void> {
  if (!tag.id) throw new Error("缺少标签标识。");
  await adminClient.fetch.DELETE("/api/v1/admin/tags/{tagId}", {
    params: { path: { tagId: tag.id } },
    body: { expectedVersion: tag.version, reason },
  });
}

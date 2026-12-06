import type { components } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";

export type Tag = components["schemas"]["TagAdminView"];
export type TagGroup = components["schemas"]["TagGroupAdminView"];
export type TagFlag = "enabled" | "quickFilter";

export function tagGroupOptions() {
  return queryOptions({
    queryKey: ["console", "admin", "tag-groups"],
    queryFn: async ({ signal }): Promise<TagGroup[]> => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/tag-groups", { signal });
      if (!data) throw new Error("未收到标签字典，请重试。");
      return data;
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
/**
 * 直接切换标签组启用状态，保留其余分组属性并提交读取时的乐观锁版本。
 */
export async function toggleGroupEnabled(group: TagGroup, enabled: boolean): Promise<void> {
  if (!group.code || !group.name) throw new Error("标签组信息不完整。");
  await saveGroup(
    {
      code: group.code,
      name: group.name,
      sortOrder: group.sortOrder,
      multiSelect: group.multiSelect,
      enabled,
    },
    group,
  );
}
/**
 * 直接切换标签的启用状态或快捷筛选标记，保留其余标签字段并提交读取时的乐观锁版本。
 */
export async function updateTagToggle(
  groupId: string,
  tag: Tag,
  field: TagFlag,
  checked: boolean,
): Promise<void> {
  if (!tag.code || !tag.name || tag.description === undefined)
    throw new Error("标签信息不完整，请刷新后重试。");
  await saveTag(
    {
      groupId: tag.groupId ?? groupId,
      code: tag.code,
      name: tag.name,
      description: tag.description,
      supportNote: tag.supportNote ?? null,
      sortOrder: tag.sortOrder,
      quickFilter: tag.quickFilter,
      enabled: tag.enabled,
      [field]: checked,
    },
    tag,
  );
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

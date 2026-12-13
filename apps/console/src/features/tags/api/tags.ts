import type { components } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { catalogKeys } from "../../../lib/catalog-keys";
import { adminClient } from "../../../lib/clients";

export type Tag = components["schemas"]["TagAdminView"];
export type TagGroup = components["schemas"]["TagGroupAdminView"];
export type TagWriteResult = components["schemas"]["TagWriteResult"];
export type TagFlag = "enabled" | "quickFilter";
export type TagToggle = { field: TagFlag; checked: boolean };

function requireReceipt(result: TagWriteResult | undefined): TagWriteResult {
  if (!result) throw new Error("未收到保存回执，请刷新标签字典。");
  return result;
}

export function tagGroupOptions() {
  return queryOptions({
    queryKey: catalogKeys.tagGroups,
    queryFn: async ({ signal }): Promise<TagGroup[]> => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/tag-groups", { signal });
      if (!data) throw new Error("未收到标签字典，请重试。");
      return data;
    },
  });
}

export async function saveGroup(
  body: Omit<components["schemas"]["TagGroupFields"], "sortOrder">,
  group?: TagGroup,
): Promise<TagWriteResult> {
  if (!group) {
    const { data } = await adminClient.fetch.POST("/api/v1/admin/tag-groups", { body });
    return requireReceipt(data);
  }
  if (!group.id) throw new Error("缺少标签组标识。");
  const { data } = await adminClient.fetch.PUT("/api/v1/admin/tag-groups/{groupId}", {
    params: { path: { groupId: group.id } },
    body: { ...body, expectedVersion: group.version },
  });
  return requireReceipt(data);
}

export async function reorderTagGroups(
  items: components["schemas"]["OrderItem"][],
): Promise<TagGroup[]> {
  const { data } = await adminClient.fetch.PATCH("/api/v1/admin/tag-groups/order", {
    body: { items },
  });
  if (!data?.length) throw new Error("未收到标签组排序回执，请刷新标签字典。");
  return data;
}

export async function saveTag(
  body: Omit<components["schemas"]["TagFields"], "sortOrder">,
  tag?: Tag,
): Promise<TagWriteResult> {
  if (!tag) {
    const { data } = await adminClient.fetch.POST("/api/v1/admin/tags", { body });
    return requireReceipt(data);
  }
  if (!tag.id) throw new Error("缺少标签标识。");
  const { data } = await adminClient.fetch.PUT("/api/v1/admin/tags/{tagId}", {
    params: { path: { tagId: tag.id } },
    body: { ...body, expectedVersion: tag.version },
  });
  return requireReceipt(data);
}

export async function reorderTags(
  groupId: string,
  items: components["schemas"]["OrderItem"][],
): Promise<Tag[]> {
  const { data } = await adminClient.fetch.PATCH("/api/v1/admin/tag-groups/{groupId}/tags/order", {
    params: { path: { groupId } },
    body: { items },
  });
  if (!data?.length) throw new Error("未收到标签排序回执，请刷新标签字典。");
  return data;
}

/**
 * 直接切换标签组启用状态，省略 sortOrder 以保留后端原有序号并提交读取时的乐观锁版本。
 */
export async function toggleGroupEnabled(
  group: TagGroup,
  enabled: boolean,
): Promise<TagWriteResult> {
  if (!group.code || !group.name) throw new Error("标签组信息不完整。");
  return saveGroup(
    {
      code: group.code,
      name: group.name,
      multiSelect: group.multiSelect,
      enabled,
    },
    group,
  );
}

/**
 * 直接切换标签的启用状态或快捷筛选标记，省略 sortOrder 以保留原排序并提交读取时的乐观锁版本。
 */
export async function updateTagToggle(
  groupId: string,
  tag: Tag,
  field: TagFlag,
  checked: boolean,
): Promise<TagWriteResult> {
  if (!tag.code || !tag.name || tag.description === undefined)
    throw new Error("标签信息不完整，请刷新后重试。");
  return saveTag(
    {
      groupId: tag.groupId ?? groupId,
      code: tag.code,
      name: tag.name,
      description: tag.description,
      supportNote: tag.supportNote ?? null,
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

/** 更新缓存中指定标签组的局部字段（用于乐观更新与版本推进）。 */
export function patchGroupInList(
  groups: readonly TagGroup[],
  groupId: string,
  updater: (group: TagGroup) => TagGroup,
): TagGroup[] {
  return groups.map((group) => (group.id === groupId ? updater(group) : group));
}

/** 更新缓存中指定标签的局部字段（用于乐观更新与版本推进）。 */
export function patchTagInList(
  groups: readonly TagGroup[],
  groupId: string,
  tagId: string,
  updater: (tag: Tag) => Tag,
): TagGroup[] {
  return groups.map((group) => {
    if (group.id !== groupId) return group;
    return {
      ...group,
      tags: (group.tags ?? []).map((tag) => (tag.id === tagId ? updater(tag) : tag)),
    };
  });
}

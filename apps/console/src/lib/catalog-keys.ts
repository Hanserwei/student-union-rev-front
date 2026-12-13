/** 车库导入可能同时创建三种资源，沿用各管理页的前缀以一并刷新详情和统计。 */
export const catalogKeys = {
  listings: ["console", "admin", "listings"],
  regions: ["console", "admin", "regions"],
  tagGroups: ["console", "admin", "tag-groups"],
} as const;

import type { components } from "@student-union/api-client";
import { HttpResponse, http } from "msw";
import { beforeEach } from "vitest";
import { operationsServer } from "./operations-server";

export const groupId = "1aafd6f1-de70-4a50-99f6-3c40b8b9953d";
export const emptyGroupId = "2aafd6f1-de70-4a50-99f6-3c40b8b9953d";
export const styleGroupId = "3aafd6f1-de70-4a50-99f6-3c40b8b9953d";
export const tag = {
  id: "b55233d2-5376-4170-9426-8ec351342417",
  groupId,
  code: "portrait",
  name: "肖像",
  description: "人像摄影",
  quickFilter: false,
  enabled: true,
  sortOrder: 0,
  listingCount: 0,
  collectionCount: 0,
  version: 2,
} satisfies components["schemas"]["TagAdminView"];
export const usedTag = {
  ...tag,
  id: "c55233d2-5376-4170-9426-8ec351342417",
  code: "outdoor",
  name: "外景",
  listingCount: 3,
  collectionCount: 1,
  version: 4,
} satisfies components["schemas"]["TagAdminView"];
const styleTag = {
  ...tag,
  id: "d55233d2-5376-4170-9426-8ec351342417",
  groupId: styleGroupId,
  code: "vintage",
  name: "胶片复古",
  description: "",
  quickFilter: true,
  enabled: true,
  sortOrder: 1,
  version: 1,
} satisfies components["schemas"]["TagAdminView"];
export const group = {
  id: groupId,
  code: "photo",
  name: "摄影",
  enabled: true,
  multiSelect: true,
  sortOrder: 1,
  version: 5,
  tags: [tag],
} satisfies components["schemas"]["TagGroupAdminView"];
export const styleGroup = {
  id: styleGroupId,
  code: "style",
  name: "风格",
  enabled: false,
  multiSelect: false,
  sortOrder: 2,
  version: 3,
  tags: [styleTag],
} satisfies components["schemas"]["TagGroupAdminView"];

export function tagServer(): ReturnType<typeof operationsServer> {
  const server = operationsServer();
  beforeEach(() =>
    server.use(http.get("*/api/v1/admin/tag-groups", () => HttpResponse.json([group]))),
  );
  return server;
}

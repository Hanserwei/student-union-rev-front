import type { components } from "@student-union/api-client";
import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { operationsServer } from "./operations-server";
import { renderRoute } from "./render-route";

const groupId = "1aafd6f1-de70-4a50-99f6-3c40b8b9953d";
const server = operationsServer();
it("再次编辑标签组应基于上次保存后的分组版本", async () => {
  let group: components["schemas"]["TagGroupAdminView"] = {
    id: groupId,
    name: "摄影",
    code: "photo",
    multiSelect: true,
    enabled: true,
    sortOrder: 0,
    version: 5,
    tags: [],
  };
  const versions: number[] = [];
  server.use(
    http.get("*/api/v1/admin/tag-groups", () => HttpResponse.json([group])),
    http.put<never, components["schemas"]["TagGroupUpdate"]>(
      `*/api/v1/admin/tag-groups/${groupId}`,
      async ({ request }) => {
        const { expectedVersion, ...fields } = await request.json();
        versions.push(expectedVersion);
        group = { ...group, ...fields, version: group.version + 1 };
        return HttpResponse.json({ id: group.id, version: group.version });
      },
    ),
  );
  await renderRoute("/admin/tags");
  for (const name of ["人像摄影", "户外摄影"]) {
    fireEvent.click(await screen.findByRole("button", { name: "编辑标签组" }));
    fireEvent.change(screen.getByLabelText("分组名称"), { target: { value: name } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await screen.findByRole("button", { name });
  }
  expect(versions).toEqual([5, 6]);
});

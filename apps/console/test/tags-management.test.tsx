import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { chooseRowAction, expectRowActionDisabled } from "./choose-option";
import { renderRoute } from "./render-route";
import { emptyGroupId, group, groupId, tag, tagServer, usedTag } from "./tag-fixtures";

const server = tagServer();

it("编辑快捷标签时应保留所属分组并提交标签自身的版本", async () => {
  let body: unknown;
  server.use(
    http.put("*/api/v1/admin/tags/:id", async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ id: tag.id, version: 3 });
    }),
  );
  const router = await renderRoute("/admin/tags");
  const nav = await screen.findByRole("navigation", { name: "标签组目录" });
  fireEvent.click(within(nav).getByRole("button", { name: "摄影" }));
  await chooseRowAction("编辑", "肖像");
  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.click(dialog.getByRole("switch", { name: "用作快捷筛选" }));
  fireEvent.click(dialog.getByRole("button", { name: "保存" }));

  await waitFor(() =>
    expect(body).toMatchObject({
      groupId,
      expectedVersion: 2,
      quickFilter: true,
      code: "portrait",
    }),
  );
  expect(router.state.location.search).toMatchObject({ groupId });
});

it("新建标签被合规规则拒绝时应把提示关联到错误字段并保留输入", async () => {
  server.use(
    http.post("*/api/v1/admin/tags", () =>
      HttpResponse.json(
        {
          code: "VALIDATION_FAILED",
          detail: "标签资料不符合合规要求",
          fieldErrors: [{ field: "name", message: "名称含低龄语义" }],
        },
        { status: 400, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  await renderRoute(`/admin/tags?groupId=${groupId}`);
  fireEvent.click(await screen.findByRole("button", { name: "新增标签" }));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("标签编码"), { target: { value: "test" } });
  fireEvent.change(dialog.getByLabelText("标签名称"), { target: { value: "测试名称" } });
  fireEvent.click(dialog.getByRole("button", { name: "保存" }));

  await waitFor(() =>
    expect(
      dialog.getByRole("textbox", { name: "标签名称", description: "名称含低龄语义" }),
    ).toHaveProperty("value", "测试名称"),
  );
});

it("新建标签组时应发送分组排序及多选设置", async () => {
  let body: unknown;
  server.use(
    http.post("*/api/v1/admin/tag-groups", async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ id: groupId, version: 0 }, { status: 201 });
    }),
  );
  await renderRoute("/admin/tags");
  fireEvent.click(await screen.findByRole("button", { name: "新建标签组" }));
  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("分组编码"), { target: { value: "topic" } });
  fireEvent.change(dialog.getByLabelText("分组名称"), { target: { value: "主题" } });
  fireEvent.click(dialog.getByRole("switch", { name: "允许多选" }));
  fireEvent.click(dialog.getByRole("button", { name: "保存" }));

  await waitFor(() =>
    expect(body).toEqual({
      code: "topic",
      name: "主题",
      sortOrder: 0,
      enabled: true,
      multiSelect: true,
    }),
  );
});

it("展示标签引用计数并对有引用标签禁用删除，删除当前空标签组后自动切换到下一个可用分组", async () => {
  let groups: components["schemas"]["TagGroupAdminView"][] = [
    { ...group, tags: [tag, usedTag] },
    {
      ...group,
      id: emptyGroupId,
      code: "empty",
      name: "空分组",
      version: 6,
      tags: [],
    },
  ];
  const deleted: { path: string; body: unknown }[] = [];
  server.use(
    http.get("*/api/v1/admin/tag-groups", () => HttpResponse.json(groups)),
    http.delete("*/api/v1/admin/tags/:tagId", async ({ request, params }) => {
      deleted.push({ path: `tag:${params.tagId}`, body: await request.json() });
      groups = groups.map((g) => ({
        ...g,
        tags: (g.tags ?? []).filter((t) => t.id !== params.tagId),
      }));
      return new HttpResponse(null, { status: 204 });
    }),
    http.delete("*/api/v1/admin/tag-groups/:groupId", async ({ request, params }) => {
      deleted.push({ path: `group:${params.groupId}`, body: await request.json() });
      groups = groups.filter((g) => g.id !== params.groupId);
      return new HttpResponse(null, { status: 204 });
    }),
  );

  const router = await renderRoute(`/admin/tags?groupId=${groupId}`);
  expect(await screen.findByText("未使用")).toBeDefined();
  expect(await screen.findByText("档案 3 / 专区 1")).toBeDefined();

  expect(screen.getByRole("button", { name: "删除标签组" })).toHaveProperty("disabled", true);
  await expectRowActionDisabled("删除", "外景");

  await chooseRowAction("删除", "肖像");
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "合并标签" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除标签" }));

  await waitFor(() =>
    expect(deleted[0]).toEqual({
      path: `tag:${tag.id}`,
      body: { expectedVersion: 2, reason: "合并标签" },
    }),
  );

  const nav = screen.getByRole("navigation", { name: "标签组目录" });
  fireEvent.click(within(nav).getByRole("button", { name: "空分组" }));
  await screen.findByRole("heading", { name: "空分组" });
  const deleteEmptyGroup = screen.getByRole("button", { name: "删除标签组" });
  expect(deleteEmptyGroup).toHaveProperty("disabled", false);
  fireEvent.click(deleteEmptyGroup);
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "清理空分组" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除标签组" }));

  await waitFor(() =>
    expect(deleted[1]).toEqual({
      path: `group:${emptyGroupId}`,
      body: { expectedVersion: 6, reason: "清理空分组" },
    }),
  );
  await waitFor(() => expect(router.state.location.search).toMatchObject({ groupId }));
});

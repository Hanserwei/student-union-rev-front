import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { renderRoute } from "./render-route";
import { emptyGroupId, group, groupId, tag, tagServer, usedTag } from "./tag-fixtures";

const server = tagServer();

async function openDropdownMenuItem(triggerName: string, menuItemLabel: string): Promise<void> {
  fireEvent.click(await screen.findByRole("button", { name: triggerName }));
  const item = await waitFor(() => {
    const found = screen
      .queryAllByRole("menuitem", { name: menuItemLabel })
      .find((el) => !el.closest('.ant-dropdown-hidden, [class*="-leave"]'));
    if (!found) throw new Error(`等待打开菜单项「${menuItemLabel}」`);
    return found;
  });
  fireEvent.click(item);
}

it("点击标签行可在右侧抽屉中编辑快捷标签，保留所属分组并提交标签自身版本", async () => {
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
  fireEvent.click(await screen.findByRole("button", { name: "编辑标签 肖像" }));

  const drawer = within(await screen.findByRole("dialog"));
  fireEvent.click(drawer.getByRole("switch", { name: "用作快捷筛选" }));
  fireEvent.change(drawer.getByLabelText("扶持说明（选填）"), {
    target: { value: "适合首次约拍参考" },
  });
  fireEvent.click(drawer.getByRole("button", { name: "保存" }));

  await waitFor(() =>
    expect(body).toMatchObject({
      groupId,
      expectedVersion: 2,
      quickFilter: true,
      code: "portrait",
      supportNote: "适合首次约拍参考",
    }),
  );
  expect(router.state.location.search).toMatchObject({ groupId });
});

it("抽屉新建标签被合规规则拒绝时应把提示关联到错误字段并保留用户输入", async () => {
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
  const drawer = within(await screen.findByRole("dialog"));
  fireEvent.change(drawer.getByLabelText("标签名称"), { target: { value: "测试名称" } });
  fireEvent.change(drawer.getByLabelText("标签编码"), { target: { value: "test" } });
  fireEvent.click(drawer.getByRole("button", { name: "保存" }));

  await waitFor(() =>
    expect(
      drawer.getByRole("textbox", { name: "标签名称", description: "名称含低龄语义" }),
    ).toHaveProperty("value", "测试名称"),
  );
});

it("左侧底部新建标签组时不显示排序输入框，仅提交编码、名称与多选设置", async () => {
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
  expect(dialog.queryByLabelText("排序")).toBeNull();
  fireEvent.change(dialog.getByLabelText("分组编码"), { target: { value: "topic" } });
  fireEvent.change(dialog.getByLabelText("分组名称"), { target: { value: "主题" } });
  fireEvent.click(dialog.getByRole("switch", { name: "允许多选" }));
  fireEvent.click(dialog.getByRole("button", { name: "保存" }));

  await waitFor(() =>
    expect(body).toEqual({
      code: "topic",
      name: "主题",
      enabled: true,
      multiSelect: true,
    }),
  );
});

it("支持底部行内快捷添加自动派生编码并连续录入，校验失败时保留输入与焦点", async () => {
  const created: unknown[] = [];
  let groups: components["schemas"]["TagGroupAdminView"][] = [{ ...group, tags: [tag] }];
  let failNext = false;

  server.use(
    http.get("*/api/v1/admin/tag-groups", () => HttpResponse.json(groups)),
    http.post("*/api/v1/admin/tags", async ({ request }) => {
      const payload = (await request.json()) as components["schemas"]["TagFields"];
      if (failNext) {
        return HttpResponse.json(
          {
            code: "VALIDATION_FAILED",
            detail: "标签资料不符合合规要求",
            fieldErrors: [{ field: "name", message: "名称不符合合规要求" }],
          },
          { status: 400, headers: { "Content-Type": "application/problem+json" } },
        );
      }
      created.push(payload);
      const added: components["schemas"]["TagAdminView"] = {
        ...tag,
        id: "e55233d2-5376-4170-9426-8ec351342417",
        code: payload.code,
        name: payload.name,
        description: payload.description,
        supportNote: payload.supportNote ?? null,
        quickFilter: payload.quickFilter,
        enabled: payload.enabled,
        sortOrder: 1,
        version: 0,
      };
      groups = [{ ...group, tags: [...(groups[0]?.tags ?? []), added] }];
      return HttpResponse.json({ id: added.id, version: 0 }, { status: 201 });
    }),
  );

  await renderRoute(`/admin/tags?groupId=${groupId}`);
  fireEvent.click(await screen.findByRole("button", { name: "添加标签" }));

  const nameInput = await screen.findByRole("textbox", { name: "快速添加标签名称" });
  const codeInput = screen.getByRole("textbox", { name: "快速添加标签编码" });

  fireEvent.change(nameInput, { target: { value: "Film Style 2026" } });
  expect(codeInput).toHaveProperty("value", "film-style-2026");

  fireEvent.keyDown(nameInput, { key: "Enter" });

  await waitFor(() =>
    expect(created[0]).toEqual({
      groupId,
      code: "film-style-2026",
      name: "Film Style 2026",
      description: "",
      supportNote: null,
      quickFilter: false,
      enabled: true,
    }),
  );
  await waitFor(() => expect(nameInput).toHaveProperty("value", ""));
  await waitFor(() => expect(document.activeElement).toBe(nameInput));

  failNext = true;
  fireEvent.change(nameInput, { target: { value: "森系" } });
  expect((codeInput as HTMLInputElement).value).toMatch(/^tag-[a-z0-9]{4}$/);
  fireEvent.keyDown(nameInput, { key: "Enter" });

  expect(await screen.findByText("名称不符合合规要求")).toBeDefined();
  expect(nameInput).toHaveProperty("value", "森系");
  await waitFor(() => expect(document.activeElement).toBe(nameInput));

  fireEvent.keyDown(nameInput, { key: "Escape" });
  await waitFor(() =>
    expect(screen.queryByRole("textbox", { name: "快速添加标签名称" })).toBeNull(),
  );
});

it("有引用标签与非空标签组删除不置灰并引导改为停用，空组与无引用标签走审计删除并切换路由", async () => {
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
  const disabledWrites: string[] = [];

  server.use(
    http.get("*/api/v1/admin/tag-groups", () => HttpResponse.json(groups)),
    http.put(`*/api/v1/admin/tags/${usedTag.id}`, async ({ request }) => {
      const body = (await request.json()) as components["schemas"]["TagUpdate"];
      disabledWrites.push(`tag:${usedTag.id}:${String(body.enabled)}`);
      groups = groups.map((g) => ({
        ...g,
        tags: (g.tags ?? []).map((t) =>
          t.id === usedTag.id ? { ...t, enabled: body.enabled, version: t.version + 1 } : t,
        ),
      }));
      return HttpResponse.json({ id: usedTag.id, version: body.expectedVersion + 1 });
    }),
    http.put(`*/api/v1/admin/tag-groups/${groupId}`, async ({ request }) => {
      const body = (await request.json()) as components["schemas"]["TagGroupUpdate"];
      disabledWrites.push(`group:${groupId}:${String(body.enabled)}`);
      groups = groups.map((g) =>
        g.id === groupId ? { ...g, enabled: body.enabled, version: g.version + 1 } : g,
      );
      return HttpResponse.json({ id: groupId, version: body.expectedVersion + 1 });
    }),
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

  // 验证引用胶囊展示明细 Popover 与诚实的列表页跳转入口
  fireEvent.click(await screen.findByRole("button", { name: "查看 外景 引用明细" }));
  expect(await screen.findByText("车库档案：3 个")).toBeDefined();
  expect(screen.getByText("主题专区：1 个")).toBeDefined();
  expect(screen.getByRole("link", { name: "前往车库档案" }).getAttribute("href")).toBe(
    "/admin/listings",
  );
  expect(screen.getByRole("link", { name: "前往主题专区" }).getAttribute("href")).toBe(
    "/admin/collections",
  );

  // 有引用标签点击删除 -> 弹出说明弹窗 -> 一键改为停用
  await openDropdownMenuItem("外景的更多操作", "删除");
  const blockedTagModal = within(await screen.findByRole("dialog"));
  expect(blockedTagModal.getByText(/仍被 3 个档案、1 个专区引用/)).toBeDefined();
  fireEvent.click(blockedTagModal.getByRole("button", { name: "改为停用" }));
  await waitFor(() => expect(disabledWrites).toContain(`tag:${usedTag.id}:false`));

  // 非空标签组点击删除 -> 弹出说明弹窗告知组内剩余标签与引用数 -> 一键改为停用
  await openDropdownMenuItem("更多分组操作", "删除标签组");
  const blockedGroupModal = within(await screen.findByRole("dialog"));
  expect(
    blockedGroupModal.getByText(/仍有 2 个标签（档案引用合计 3 次，专区引用合计 1 次）/),
  ).toBeDefined();
  fireEvent.click(blockedGroupModal.getByRole("button", { name: "改为停用" }));
  await waitFor(() => expect(disabledWrites).toContain(`group:${groupId}:false`));

  // 无引用标签点击删除 -> 走 ReasonDialog 审计删除
  await openDropdownMenuItem("肖像的更多操作", "删除");
  fireEvent.change(await screen.findByLabelText("操作理由"), { target: { value: "合并标签" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除标签" }));

  await waitFor(() =>
    expect(deleted[0]).toEqual({
      path: `tag:${tag.id}`,
      body: { expectedVersion: 2, reason: "合并标签" },
    }),
  );

  // 空标签组点击删除 -> 走 ReasonDialog 审计删除并自动切换路由至相邻分组
  const nav = screen.getByRole("navigation", { name: "标签组目录" });
  fireEvent.click(within(nav).getByRole("button", { name: "空分组" }));
  await screen.findByRole("heading", { name: "空分组" });
  await openDropdownMenuItem("更多分组操作", "删除标签组");
  fireEvent.change(await screen.findByLabelText("操作理由"), { target: { value: "清理空分组" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除标签组" }));

  await waitFor(() =>
    expect(deleted[1]).toEqual({
      path: `group:${emptyGroupId}`,
      body: { expectedVersion: 6, reason: "清理空分组" },
    }),
  );
  await waitFor(() => expect(router.state.location.search).toMatchObject({ groupId }));
});

it("聚焦标签行按 Delete/Backspace 按引用情况分流至停用引导或审计删除弹窗", async () => {
  server.use(
    http.get("*/api/v1/admin/tag-groups", () =>
      HttpResponse.json([{ ...group, tags: [tag, usedTag] }]),
    ),
  );

  await renderRoute(`/admin/tags?groupId=${groupId}`);

  // 有引用标签聚焦按 Delete -> 弹出停用引导弹窗
  const usedRow = await screen.findByRole("button", { name: "编辑标签 外景" });
  usedRow.focus();
  fireEvent.keyDown(usedRow, { key: "Delete" });
  const blockedDialog = within(await screen.findByRole("dialog"));
  expect(blockedDialog.getByText(/仍被 3 个档案、1 个专区引用/)).toBeDefined();
  fireEvent.click(blockedDialog.getByRole("button", { name: "取消" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

  // 无引用标签聚焦按 Backspace -> 弹出 ReasonDialog
  const unusedRow = screen.getByRole("button", { name: "编辑标签 肖像" });
  unusedRow.focus();
  fireEvent.keyDown(unusedRow, { key: "Backspace" });
  expect(await screen.findByLabelText("操作理由")).toBeDefined();
});

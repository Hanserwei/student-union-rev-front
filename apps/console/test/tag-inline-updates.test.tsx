import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { deferred } from "./deferred";
import { renderRoute } from "./render-route";
import { group, groupId, styleGroup, tag, tagServer } from "./tag-fixtures";

const server = tagServer();

it("切换分组再返回时，仍在提交的标签保持锁定", async () => {
  const response = deferred();
  let writes = 0;
  server.use(
    http.get("*/api/v1/admin/tag-groups", () => HttpResponse.json([group, styleGroup])),
    http.put("*/api/v1/admin/tags/:id", async () => {
      writes++;
      await response.promise;
      return HttpResponse.json({ id: tag.id, version: 3 });
    }),
  );

  await renderRoute("/admin/tags");
  fireEvent.click(await screen.findByRole("button", { name: "切换 肖像 快捷筛选" }));
  const nav = within(screen.getByRole("navigation", { name: "标签组目录" }));
  try {
    fireEvent.click(nav.getByRole("button", { name: "风格" }));
    expect(await screen.findByRole("switch", { name: "切换 胶片复古 启用状态" })).toHaveProperty(
      "disabled",
      false,
    );
    fireEvent.click(nav.getByRole("button", { name: "摄影" }));
    const toggle = await screen.findByRole("switch", { name: "切换 肖像 启用状态" });
    expect(toggle).toHaveProperty("disabled", true);
    fireEvent.click(toggle);
    expect(writes).toBe(1);
  } finally {
    response.resolve();
  }
  await waitFor(() =>
    expect(screen.getByRole("switch", { name: "切换 肖像 启用状态" })).toHaveProperty(
      "disabled",
      false,
    ),
  );
});

it("启停标签的请求完成时保留随后打开的新增抽屉输入", async () => {
  const response = deferred();
  server.use(
    http.put("*/api/v1/admin/tags/:id", async () => {
      await response.promise;
      return HttpResponse.json({ id: tag.id, version: 3 });
    }),
  );

  await renderRoute("/admin/tags");
  const toggle = await screen.findByRole("switch", { name: "切换 肖像 启用状态" });
  fireEvent.click(toggle);
  try {
    fireEvent.click(screen.getByRole("button", { name: "新增标签" }));
    const form = within(await screen.findByRole("dialog"));
    fireEvent.change(form.getByLabelText("标签名称"), { target: { value: "未保存的标签" } });
  } finally {
    response.resolve();
  }

  await waitFor(() => expect(toggle).toHaveProperty("disabled", false));
  expect(screen.getByLabelText("标签名称")).toHaveProperty("value", "未保存的标签");
});

it("支持行内开关与星标一键切换标签组启用、标签启用与快捷筛选状态", async () => {
  let currentGroup: components["schemas"]["TagGroupAdminView"] = { ...group, tags: [{ ...tag }] };
  const groupWrites: unknown[] = [];
  const tagWrites: unknown[] = [];

  server.use(
    http.get("*/api/v1/admin/tag-groups", () => HttpResponse.json([currentGroup])),
    http.put(`*/api/v1/admin/tag-groups/${groupId}`, async ({ request }) => {
      const body = (await request.json()) as components["schemas"]["TagGroupUpdate"];
      groupWrites.push(body);
      currentGroup = { ...currentGroup, enabled: body.enabled, version: currentGroup.version + 1 };
      return HttpResponse.json({ id: currentGroup.id, version: currentGroup.version });
    }),
    http.put(`*/api/v1/admin/tags/${tag.id}`, async ({ request }) => {
      const body = (await request.json()) as components["schemas"]["TagUpdate"];
      tagWrites.push(body);
      const [currentTag] = currentGroup.tags ?? [];
      if (currentTag) {
        currentGroup = {
          ...currentGroup,
          tags: [
            {
              ...currentTag,
              enabled: body.enabled,
              quickFilter: body.quickFilter,
              version: currentTag.version + 1,
            },
          ],
        };
      }
      return HttpResponse.json({ id: tag.id, version: body.expectedVersion + 1 });
    }),
  );

  await renderRoute("/admin/tags");

  const starButton = await screen.findByRole("button", { name: "切换 肖像 快捷筛选" });
  fireEvent.click(starButton);
  await waitFor(() =>
    expect(tagWrites[0]).toMatchObject({
      groupId,
      code: "portrait",
      name: "肖像",
      quickFilter: true,
      enabled: true,
      expectedVersion: 2,
    }),
  );

  await waitFor(() => expect(starButton.getAttribute("aria-pressed")).toBe("true"));
  const enabledSwitch = screen.getByRole("switch", { name: "切换 肖像 启用状态" });
  fireEvent.click(enabledSwitch);
  await waitFor(() =>
    expect(tagWrites[1]).toMatchObject({
      quickFilter: true,
      enabled: false,
      expectedVersion: 3,
    }),
  );

  const groupSwitch = screen.getByRole("switch", { name: "切换标签组 摄影 启用状态" });
  fireEvent.click(groupSwitch);
  await waitFor(() =>
    expect(groupWrites[0]).toEqual({
      code: "photo",
      name: "摄影",
      multiSelect: true,
      enabled: false,
      expectedVersion: 5,
    }),
  );
});

it("行内切换乐观更新失败时自动回滚状态并展示错误提示", async () => {
  const response = deferred();
  server.use(
    http.put(`*/api/v1/admin/tags/${tag.id}`, async () => {
      await response.promise;
      return HttpResponse.json(
        { code: "INTERNAL_ERROR", detail: "内部堆栈不应泄露", traceId: "trace-rollback-500" },
        { status: 500, headers: { "Content-Type": "application/problem+json" } },
      );
    }),
  );

  await renderRoute("/admin/tags");
  const enabledSwitch = await screen.findByRole("switch", { name: "切换 肖像 启用状态" });
  expect(enabledSwitch.getAttribute("aria-checked")).toBe("true");

  fireEvent.click(enabledSwitch);
  // 乐观更新：请求尚未返回时界面已切至关闭态
  await waitFor(() => expect(enabledSwitch.getAttribute("aria-checked")).toBe("false"));

  response.resolve();
  // 失败后自动回滚回启用态并展示脱敏错误提示与可追踪 traceId
  await waitFor(() => expect(enabledSwitch.getAttribute("aria-checked")).toBe("true"));
  expect(await screen.findByText(/trace-rollback-500/)).toBeDefined();
  expect(screen.queryByText("内部堆栈不应泄露")).toBeNull();
});

it("行内开关遇到 409 冲突时回滚状态、展示冲突提示并在刷新后基于最新版本重试", async () => {
  let currentTag: components["schemas"]["TagAdminView"] = { ...tag, version: 2 };
  let attempts = 0;

  server.use(
    http.get("*/api/v1/admin/tag-groups", () =>
      HttpResponse.json([{ ...group, tags: [currentTag] }]),
    ),
    http.put(`*/api/v1/admin/tags/${tag.id}`, async ({ request }) => {
      attempts += 1;
      const body = (await request.json()) as components["schemas"]["TagUpdate"];
      if (attempts === 1) {
        currentTag = { ...currentTag, version: 6 };
        return HttpResponse.json(
          { code: "CONFLICT", detail: "标签已被他人修改" },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        );
      }
      expect(body.expectedVersion).toBe(6);
      currentTag = { ...currentTag, quickFilter: body.quickFilter, version: 7 };
      return HttpResponse.json({ id: currentTag.id, version: 7 });
    }),
  );

  await renderRoute("/admin/tags");
  const starButton = await screen.findByRole("button", { name: "切换 肖像 快捷筛选" });
  fireEvent.click(starButton);
  expect(await screen.findByText("标签已被他人修改")).toBeDefined();
  expect(starButton.getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByRole("switch", { name: "切换 肖像 启用状态" })).toHaveProperty(
    "disabled",
    true,
  );

  fireEvent.click(screen.getByRole("button", { name: "重新加载最新版本" }));
  await waitFor(() => expect(screen.queryByText("标签已被他人修改")).toBeNull());

  fireEvent.click(starButton);
  await waitFor(() => expect(starButton.getAttribute("aria-pressed")).toBe("true"));
});

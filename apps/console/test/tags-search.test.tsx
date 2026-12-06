import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { deferred } from "./deferred";
import { renderRoute } from "./render-route";
import { group, groupId, styleGroup, styleGroupId, tag, tagServer, usedTag } from "./tag-fixtures";

const server = tagServer();

it("默认自动选中首个标签组，点击左侧目录可原地切换并同步路由", async () => {
  server.use(http.get("*/api/v1/admin/tag-groups", () => HttpResponse.json([group, styleGroup])));

  const router = await renderRoute("/admin/tags");
  expect(await screen.findByText("肖像")).toBeDefined();
  const nav = screen.getByRole("navigation", { name: "标签组目录" });
  expect(within(nav).getByRole("button", { name: "摄影" }).getAttribute("aria-current")).toBe(
    "true",
  );

  fireEvent.click(within(nav).getByRole("button", { name: "风格" }));

  expect(await screen.findByText("胶片复古")).toBeDefined();
  expect(within(nav).getByRole("button", { name: "风格" }).getAttribute("aria-current")).toBe(
    "true",
  );
  expect(router.state.location.search).toMatchObject({ groupId: styleGroupId });
});

it("顶部搜索实时过滤分组与标签、高亮关键词、自动切换命中分组并滚动至首个命中标签", async () => {
  const scrollIntoView = vi.fn();
  const originalScrollIntoView = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = scrollIntoView;

  server.use(
    http.get("*/api/v1/admin/tag-groups", () =>
      HttpResponse.json([{ ...group, tags: [tag, usedTag] }, styleGroup]),
    ),
  );

  try {
    const router = await renderRoute(`/admin/tags?groupId=${groupId}`);
    const search = await screen.findByRole("textbox", { name: "搜索标签字典" });
    fireEvent.change(search, { target: { value: "胶片" } });

    const nav = await screen.findByRole("navigation", { name: "标签组目录" });
    expect(within(nav).queryByRole("button", { name: "摄影" })).toBeNull();
    expect(within(nav).getByRole("button", { name: "风格" })).toBeDefined();
    expect(within(nav).getByText("匹配 1 项")).toBeDefined();

    // 验证纯 React 关键词高亮标记 <mark> 与自动滚动至可视区
    const marks = document.querySelectorAll("mark");
    expect(Array.from(marks).some((node) => node.textContent === "胶片")).toBe(true);
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ q: "胶片", groupId: styleGroupId }),
    );

    // 按编码搜索仍可命中并切换至对应分组
    fireEvent.change(search, { target: { value: "vintage" } });
    expect(within(nav).getByRole("button", { name: "风格" })).toBeDefined();
    expect(screen.getByText("胶片复古")).toBeDefined();
    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({ q: "vintage", groupId: styleGroupId }),
    );

    fireEvent.click(screen.getByRole("button", { name: "清空搜索" }));
    expect(within(nav).getByRole("button", { name: "摄影" })).toBeDefined();
    expect(within(nav).getByRole("button", { name: "风格" })).toBeDefined();
    await waitFor(() => expect(router.state.location.search.q).toBeUndefined());
  } finally {
    Element.prototype.scrollIntoView = originalScrollIntoView;
  }
});

it("深链接恢复关键词，切换分组及后退时保留原搜索结果", async () => {
  server.use(
    http.get("*/api/v1/admin/tag-groups", () =>
      HttpResponse.json([group, { ...styleGroup, name: "摄影风格" }]),
    ),
  );
  const router = await renderRoute(`/admin/tags?q=摄影&groupId=${groupId}`);
  const input = await screen.findByRole("textbox", { name: "搜索标签字典" });
  expect(input).toHaveProperty("value", "摄影");
  fireEvent.click(await screen.findByRole("button", { name: "摄影风格" }));
  await waitFor(() =>
    expect(router.state.location.search).toMatchObject({ q: "摄影", groupId: styleGroupId }),
  );

  await act(() => router.history.back());
  await screen.findByRole("heading", { name: "摄影" });
  expect(input).toHaveProperty("value", "摄影");
});

it("组名和部分标签同时命中时仍展示该组全部标签", async () => {
  server.use(
    http.get("*/api/v1/admin/tag-groups", () =>
      HttpResponse.json([{ ...group, tags: [tag, { ...usedTag, description: "户外场地" }] }]),
    ),
  );
  await renderRoute("/admin/tags");
  fireEvent.change(await screen.findByLabelText("搜索标签字典"), { target: { value: "摄影" } });

  expect(await screen.findByText("外景", { exact: true })).toBeDefined();
  expect(screen.getByText("分组匹配")).toBeDefined();
});

it("支持 Ctrl+K 聚焦搜索框与上下方向键切换标签组，并在输入态下安全让渡", async () => {
  server.use(http.get("*/api/v1/admin/tag-groups", () => HttpResponse.json([group, styleGroup])));

  const router = await renderRoute("/admin/tags");
  await screen.findByRole("heading", { name: "摄影" });

  // 按 ↓ 键切换到下一个标签组「风格」
  fireEvent.keyDown(window, { key: "ArrowDown" });
  await screen.findByRole("heading", { name: "风格" });
  expect(router.state.location.search).toMatchObject({ groupId: styleGroupId });

  // 按 Ctrl+K 聚焦搜索框
  const search = screen.getByRole("textbox", { name: "搜索标签字典" });
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
  expect(document.activeElement).toBe(search);

  // 搜索框输入态下按 ↑ 不应切换分组
  fireEvent.keyDown(search, { key: "ArrowUp" });
  expect(router.state.location.search).toMatchObject({ groupId: styleGroupId });
});

it("返回字典时先等服务器确认分组存在，再决定是否清理深链接", async () => {
  const router = await renderRoute("/admin/tags");
  await screen.findByRole("heading", { name: "摄影" });
  await act(() => router.navigate({ to: "/forbidden" }));
  const response = deferred();
  server.use(
    http.get("*/api/v1/admin/tag-groups", async () => {
      await response.promise;
      return HttpResponse.json([group, styleGroup]);
    }),
  );

  try {
    await act(() => router.navigate({ to: "/admin/tags", search: { groupId: styleGroupId } }));
    await screen.findByRole("navigation", { name: "标签组目录" });
  } finally {
    response.resolve();
  }
  await screen.findByRole("heading", { name: "风格" });
  expect(router.state.location.search).toMatchObject({ groupId: styleGroupId });
});

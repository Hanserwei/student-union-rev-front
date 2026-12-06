import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { deferred } from "./deferred";
import { renderRoute } from "./render-route";
import { group, groupId, styleGroup, tag, tagServer, usedTag } from "./tag-fixtures";

const server = tagServer();

it("支持通过原生拖拽与键盘快捷键调整标签组和组内标签顺序，并在撤销时携带最新 version 还原", async () => {
  const groupOrderPayloads: Array<components["schemas"]["OrderRequest"]> = [];
  const tagOrderPayloads: Array<components["schemas"]["OrderRequest"]> = [];
  let groups: components["schemas"]["TagGroupAdminView"][] = [
    { ...group, tags: [tag, usedTag] },
    styleGroup,
  ];

  server.use(
    http.get("*/api/v1/admin/tag-groups", () => HttpResponse.json(groups)),
    http.patch("*/api/v1/admin/tag-groups/order", async ({ request }) => {
      const payload = (await request.json()) as components["schemas"]["OrderRequest"];
      groupOrderPayloads.push(payload);
      const byId = new Map(groups.map((item) => [item.id, item]));
      groups = payload.items.flatMap((entry) => {
        const current = byId.get(entry.id);
        return current
          ? [{ ...current, sortOrder: entry.sortOrder, version: current.version + 1 }]
          : [];
      });
      return HttpResponse.json(groups);
    }),
    http.patch(`*/api/v1/admin/tag-groups/${groupId}/tags/order`, async ({ request }) => {
      const payload = (await request.json()) as components["schemas"]["OrderRequest"];
      tagOrderPayloads.push(payload);
      const currentGroup = groups.find((item) => item.id === groupId);
      const byId = new Map((currentGroup?.tags ?? []).map((item) => [item.id, item]));
      const nextTags = payload.items.flatMap((entry) => {
        const current = byId.get(entry.id);
        return current
          ? [{ ...current, sortOrder: entry.sortOrder, version: current.version + 1 }]
          : [];
      });
      groups = groups.map((item) => (item.id === groupId ? { ...item, tags: nextTags } : item));
      return HttpResponse.json(nextTags);
    }),
  );

  await renderRoute(`/admin/tags?groupId=${groupId}`);
  await screen.findByRole("heading", { name: "摄影" });

  // 通过键盘手柄上移第二个标签组「风格」
  const styleHandle = screen.getByRole("button", { name: "调整标签组 风格 的顺序" });
  fireEvent.keyDown(styleHandle, { key: "ArrowUp", altKey: true });

  await waitFor(() =>
    expect(groupOrderPayloads[0]).toEqual({
      items: [
        { id: styleGroup.id, expectedVersion: styleGroup.version, sortOrder: 0 },
        { id: group.id, expectedVersion: group.version, sortOrder: 1 },
      ],
    }),
  );

  // 点击 Toast 中的「撤销」，应基于 PATCH 返回的 bumped version（4 / 6）还原原顺序
  const groupToast = (await screen.findByText("已调整标签组顺序")).closest('[role="alert"]');
  expect(groupToast).not.toBeNull();
  if (groupToast instanceof HTMLElement) {
    fireEvent.click(within(groupToast).getByRole("button", { name: "撤销" }));
  }

  await waitFor(() =>
    expect(groupOrderPayloads[1]).toEqual({
      items: [
        { id: group.id, expectedVersion: group.version + 1, sortOrder: 0 },
        { id: styleGroup.id, expectedVersion: styleGroup.version + 1, sortOrder: 1 },
      ],
    }),
  );

  // 通过原生 HTML5 拖拽交换组内标签「外景」到首位
  const tagList = screen.getByRole("list", { name: "摄影标签列表" });
  const rows = within(tagList).getAllByRole("listitem");
  const firstRow = rows[0];
  const secondRow = rows[1];
  expect(firstRow).toBeDefined();
  expect(secondRow).toBeDefined();
  if (firstRow && secondRow) {
    const dataTransfer = {
      effectAllowed: "move",
      dropEffect: "move",
      setData: () => {},
    };
    fireEvent.dragStart(secondRow, { dataTransfer });
    fireEvent.dragOver(firstRow, { dataTransfer });
    fireEvent.drop(firstRow, { dataTransfer });
    fireEvent.dragEnd(secondRow);
  }

  await waitFor(() =>
    expect(tagOrderPayloads[0]).toEqual({
      items: [
        { id: usedTag.id, expectedVersion: usedTag.version, sortOrder: 0 },
        { id: tag.id, expectedVersion: tag.version, sortOrder: 1 },
      ],
    }),
  );

  // 点击撤销，验证基于最新 version（3 / 5）恢复标签顺序
  const tagToast = (await screen.findByText("已调整标签顺序")).closest('[role="alert"]');
  expect(tagToast).not.toBeNull();
  if (tagToast instanceof HTMLElement) {
    fireEvent.click(within(tagToast).getByRole("button", { name: "撤销" }));
  }

  await waitFor(() =>
    expect(tagOrderPayloads[1]).toEqual({
      items: [
        { id: tag.id, expectedVersion: tag.version + 1, sortOrder: 0 },
        { id: usedTag.id, expectedVersion: usedTag.version + 1, sortOrder: 1 },
      ],
    }),
  );
});

it("拖拽排序失败时自动回滚顺序并展示错误提示，搜索状态下禁用排序手柄", async () => {
  const response = deferred();
  server.use(
    http.get("*/api/v1/admin/tag-groups", () =>
      HttpResponse.json([{ ...group, tags: [tag, usedTag] }, styleGroup]),
    ),
    http.patch(`*/api/v1/admin/tag-groups/${groupId}/tags/order`, async () => {
      await response.promise;
      return HttpResponse.json(
        { code: "CONFLICT", detail: "标签排序版本冲突" },
        { status: 409, headers: { "Content-Type": "application/problem+json" } },
      );
    }),
  );

  await renderRoute(`/admin/tags?groupId=${groupId}`);
  const list = await screen.findByRole("list", { name: "摄影标签列表" });

  const moveHandle = screen.getByRole("button", { name: "调整标签 外景 的顺序" });
  fireEvent.keyDown(moveHandle, { key: "ArrowUp" });

  // 乐观更新：请求返回前「外景」已排至第一位
  await waitFor(() => {
    const orderedTitles = within(list)
      .getAllByRole("button", { name: /^编辑标签 / })
      .map((el) => el.getAttribute("aria-label"));
    expect(orderedTitles).toEqual(["编辑标签 外景", "编辑标签 肖像"]);
  });

  response.resolve();
  // 409 失败后自动回滚回「肖像 -> 外景」并展示冲突提示
  await waitFor(() => {
    const orderedTitles = within(list)
      .getAllByRole("button", { name: /^编辑标签 / })
      .map((el) => el.getAttribute("aria-label"));
    expect(orderedTitles).toEqual(["编辑标签 肖像", "编辑标签 外景"]);
  });
  expect(await screen.findByText("标签排序版本冲突")).toBeDefined();

  // 输入搜索词后禁用排序手柄
  const search = screen.getByRole("textbox", { name: "搜索标签字典" });
  fireEvent.change(search, { target: { value: "摄影" } });
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "调整标签 肖像 的顺序" })).toHaveProperty(
      "disabled",
      true,
    ),
  );
});

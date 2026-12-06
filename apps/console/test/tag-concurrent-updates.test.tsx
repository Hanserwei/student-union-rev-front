import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { deferred } from "./deferred";
import { renderRoute } from "./render-route";
import { group, styleGroup, tag, tagServer, usedTag } from "./tag-fixtures";

const server = tagServer();

it("一行写入失败时保留另一行已保存的快捷筛选状态", async () => {
  const first = deferred();
  server.use(
    http.get("*/api/v1/admin/tag-groups", () =>
      HttpResponse.json([{ ...group, tags: [tag, usedTag] }]),
    ),
    http.put(`*/api/v1/admin/tags/${tag.id}`, async () => {
      await first.promise;
      return HttpResponse.error();
    }),
    http.put(`*/api/v1/admin/tags/${usedTag.id}`, () =>
      HttpResponse.json({ id: usedTag.id, version: usedTag.version + 1 }),
    ),
  );

  await renderRoute("/admin/tags");
  const firstToggle = await screen.findByRole("switch", { name: "切换 肖像 启用状态" });
  const secondToggle = screen.getByRole("button", { name: "切换 外景 快捷筛选" });
  fireEvent.click(firstToggle);
  try {
    fireEvent.click(secondToggle);
    await screen.findByText("已设为快捷筛选");
  } finally {
    first.resolve();
  }

  await waitFor(() => expect(firstToggle).toHaveProperty("disabled", false));
  expect(secondToggle.getAttribute("aria-pressed")).toBe("true");
});

it("分组排序失败时保留进行期间已保存的组内标签修改", async () => {
  const sorting = deferred();
  server.use(
    http.get("*/api/v1/admin/tag-groups", () => HttpResponse.json([group, styleGroup])),
    http.patch("*/api/v1/admin/tag-groups/order", async () => {
      await sorting.promise;
      return HttpResponse.json(
        { detail: "分组顺序已变化" },
        { status: 409, headers: { "Content-Type": "application/problem+json" } },
      );
    }),
    http.put(`*/api/v1/admin/tags/${tag.id}`, () =>
      HttpResponse.json({ id: tag.id, version: tag.version + 1 }),
    ),
  );
  await renderRoute(`/admin/tags?groupId=${group.id}`);
  fireEvent.keyDown(await screen.findByRole("button", { name: "调整标签组 风格 的顺序" }), {
    key: "ArrowUp",
  });
  const toggle = screen.getByRole("button", { name: "切换 肖像 快捷筛选" });
  try {
    fireEvent.click(toggle);
    await screen.findByText("已设为快捷筛选");
  } finally {
    sorting.resolve();
  }

  await screen.findByText("分组顺序已变化");
  expect(toggle.getAttribute("aria-pressed")).toBe("true");
});

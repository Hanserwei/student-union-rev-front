import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { operationsServer } from "./operations-server";
import { renderRoute } from "./render-route";
import { tag } from "./tag-fixtures";

const groupId = "1aafd6f1-de70-4a50-99f6-3c40b8b9953d";
const server = operationsServer();

async function openGroupMenuEdit(): Promise<void> {
  fireEvent.click(await screen.findByRole("button", { name: "更多分组操作" }));
  const item = await waitFor(() => {
    const found = screen
      .queryAllByRole("menuitem", { name: "编辑标签组" })
      .find((el) => !el.closest('.ant-dropdown-hidden, [class*="-leave"]'));
    if (!found) throw new Error("等待打开编辑标签组菜单项");
    return found;
  });
  fireEvent.click(item);
}

it("再次编辑标签组应基于上次保存后的分组版本连续推进", async () => {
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
        const { expectedVersion, sortOrder, ...fields } = await request.json();
        versions.push(expectedVersion);
        group = {
          ...group,
          ...fields,
          sortOrder: sortOrder ?? group.sortOrder,
          version: group.version + 1,
        };
        return HttpResponse.json({ id: group.id, version: group.version });
      },
    ),
  );

  await renderRoute("/admin/tags");
  for (const name of ["人像摄影", "户外摄影"]) {
    await openGroupMenuEdit();
    fireEvent.change(await screen.findByLabelText("分组名称"), { target: { value: name } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await screen.findByRole("button", { name });
  }
  expect(versions).toEqual([5, 6]);
});

it("切换标签组与标签状态后点击撤销，应基于返回的最新 version 连续推进版本", async () => {
  let currentGroup: components["schemas"]["TagGroupAdminView"] = {
    id: groupId,
    name: "摄影",
    code: "photo",
    multiSelect: true,
    enabled: true,
    sortOrder: 0,
    version: 5,
    tags: [{ ...tag, groupId, version: 2 }],
  };
  const groupPayloads: Array<{ enabled: boolean; expectedVersion: number }> = [];
  const tagPayloads: Array<{ quickFilter: boolean; expectedVersion: number }> = [];

  server.use(
    http.get("*/api/v1/admin/tag-groups", () => HttpResponse.json([currentGroup])),
    http.put<never, components["schemas"]["TagGroupUpdate"]>(
      `*/api/v1/admin/tag-groups/${groupId}`,
      async ({ request }) => {
        const body = await request.json();
        groupPayloads.push({ enabled: body.enabled, expectedVersion: body.expectedVersion });
        currentGroup = {
          ...currentGroup,
          enabled: body.enabled,
          version: body.expectedVersion + 1,
        };
        return HttpResponse.json({ id: groupId, version: currentGroup.version });
      },
    ),
    http.put<never, components["schemas"]["TagUpdate"]>(
      `*/api/v1/admin/tags/${tag.id}`,
      async ({ request }) => {
        const body = await request.json();
        tagPayloads.push({ quickFilter: body.quickFilter, expectedVersion: body.expectedVersion });
        const nextVersion = body.expectedVersion + 1;
        currentGroup = {
          ...currentGroup,
          tags: (currentGroup.tags ?? []).map((item) =>
            item.id === tag.id
              ? { ...item, quickFilter: body.quickFilter, version: nextVersion }
              : item,
          ),
        };
        return HttpResponse.json({ id: tag.id, version: nextVersion });
      },
    ),
  );

  await renderRoute("/admin/tags");

  // 切换标签组状态 -> 撤销 -> 再次切换，验证版本 5 -> 6 -> 7
  const groupSwitch = await screen.findByRole("switch", { name: "切换标签组 摄影 启用状态" });
  fireEvent.click(groupSwitch);
  const disabledToast = (await screen.findByText("已停用标签组")).closest('[role="alert"]');
  expect(disabledToast).not.toBeNull();
  if (disabledToast instanceof HTMLElement) {
    fireEvent.click(within(disabledToast).getByRole("button", { name: "撤销" }));
  }

  await waitFor(() =>
    expect(groupPayloads).toEqual([
      { enabled: false, expectedVersion: 5 },
      { enabled: true, expectedVersion: 6 },
    ]),
  );

  fireEvent.click(groupSwitch);
  await waitFor(() => expect(groupPayloads[2]).toEqual({ enabled: false, expectedVersion: 7 }));

  // 切换标签星标快捷筛选 -> 撤销，验证版本 2 -> 3
  const starButton = screen.getByRole("button", { name: "切换 肖像 快捷筛选" });
  fireEvent.click(starButton);
  await waitFor(() => expect(tagPayloads).toEqual([{ quickFilter: true, expectedVersion: 2 }]));
  const starToast = (await screen.findByText("已设为快捷筛选")).closest('[role="alert"]');
  expect(starToast).not.toBeNull();
  if (starToast instanceof HTMLElement) {
    fireEvent.click(within(starToast).getByRole("button", { name: "撤销" }));
  }

  await waitFor(() =>
    expect(tagPayloads).toEqual([
      { quickFilter: true, expectedVersion: 2 },
      { quickFilter: false, expectedVersion: 3 },
    ]),
  );
  await waitFor(() => expect(starButton.getAttribute("aria-pressed")).toBe("false"));
});

import { ApiProblemError } from "@student-union/api-client";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "antd";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import type { ReorderableItem } from "../src/lib/order-list";
import { ReorderDialog } from "../src/lib/reorder-dialog";

afterEach(() => cleanup());

const initialItems: ReorderableItem[] = [
  { key: "a", title: "甲项", currentOrder: 0, version: 1 },
  { key: "b", title: "乙项", currentOrder: 1, version: 2 },
  { key: "c", title: "丙项", currentOrder: 2, version: 3 },
];

it("支持上移、下移、置顶、置底与重置顺序，无变化时禁用保存按钮", async () => {
  const onSave = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  render(
    <App>
      <ReorderDialog title="调整测试排序" items={initialItems} onSave={onSave} onClose={onClose} />
    </App>,
  );

  const dialog = within(screen.getByRole("dialog"));
  const save = dialog.getByRole("button", { name: "保存排序" });
  const reset = dialog.getByRole("button", { name: "重置顺序" });

  expect(save).toHaveProperty("disabled", true);
  expect(reset).toHaveProperty("disabled", true);
  expect(dialog.getByText("共 3 项 · 顺序未变化")).toBeDefined();

  fireEvent.click(dialog.getByRole("button", { name: "置顶 丙项" }));
  expect(save).toHaveProperty("disabled", false);
  expect(reset).toHaveProperty("disabled", false);
  expect(dialog.getByText("共 3 项 · 已调整 3 项")).toBeDefined();
  expect(dialog.getByText("原序 2 → 新序 0")).toBeDefined();

  fireEvent.click(dialog.getByRole("button", { name: "置底 丙项" }));
  expect(save).toHaveProperty("disabled", true);
  expect(dialog.getByText("共 3 项 · 顺序未变化")).toBeDefined();

  fireEvent.click(dialog.getByRole("button", { name: "下移 甲项" }));
  expect(dialog.getByText("共 3 项 · 已调整 2 项")).toBeDefined();

  fireEvent.click(reset);
  expect(save).toHaveProperty("disabled", true);

  fireEvent.click(dialog.getByRole("button", { name: "上移 乙项" }));
  fireEvent.click(save);

  await waitFor(() =>
    expect(onSave).toHaveBeenCalledWith([
      expect.objectContaining({ item: initialItems[1], sortOrder: 0, moved: true }),
      expect.objectContaining({ item: initialItems[0], sortOrder: 1, moved: true }),
      expect.objectContaining({ item: initialItems[2], sortOrder: 2, moved: false }),
    ]),
  );
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
});

it("遇到 409 冲突时锁定保存按钮，点击刷新最新顺序后恢复并提交最新版本", async () => {
  const saved: unknown[] = [];
  function Harness() {
    const [items, setItems] = useState<ReorderableItem[]>(initialItems);
    return (
      <App>
        <ReorderDialog
          title="冲突恢复测试"
          items={items}
          onReload={async () => {
            setItems([
              { key: "a", title: "甲项", currentOrder: 0, version: 10 },
              { key: "b", title: "乙项", currentOrder: 1, version: 11 },
              { key: "c", title: "丙项", currentOrder: 2, version: 12 },
            ]);
          }}
          onSave={async (ordered) => {
            saved.push(
              ordered.map(({ item, sortOrder }) => ({ key: item.key, v: item.version, sortOrder })),
            );
            if (saved.length === 1) {
              throw new ApiProblemError(new Response(null, { status: 409 }), {
                code: "CONFLICT",
                detail: "版本已过期",
              });
            }
          }}
          onClose={() => {}}
        />
      </App>
    );
  }

  render(<Harness />);
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.click(dialog.getByRole("button", { name: "上移 乙项" }));
  fireEvent.click(dialog.getByRole("button", { name: "保存排序" }));

  expect(await dialog.findByText("列表顺序或数据已被他人修改")).toBeDefined();
  expect(dialog.getByRole("button", { name: "保存排序" })).toHaveProperty("disabled", true);

  fireEvent.click(dialog.getByRole("button", { name: "刷新最新顺序" }));
  await waitFor(() => expect(dialog.queryByText("列表顺序或数据已被他人修改")).toBeNull());
  expect(dialog.getByRole("button", { name: "保存排序" })).toHaveProperty("disabled", true);

  fireEvent.click(dialog.getByRole("button", { name: "上移 乙项" }));
  fireEvent.click(dialog.getByRole("button", { name: "保存排序" }));

  await waitFor(() => expect(saved).toHaveLength(2));
  expect(saved[1]).toEqual([
    { key: "b", v: 11, sortOrder: 0 },
    { key: "a", v: 10, sortOrder: 1 },
    { key: "c", v: 12, sortOrder: 2 },
  ]);
});

it("冲突后刷新失败时继续锁定旧稿，直到成功读取最新顺序", async () => {
  const reload = vi.fn().mockRejectedValueOnce(new Error("读取失败")).mockResolvedValue(undefined);
  const save = vi
    .fn()
    .mockRejectedValue(new ApiProblemError(new Response(null, { status: 409 }), {}));
  render(
    <App>
      <ReorderDialog
        title="调整顺序"
        items={initialItems}
        onSave={save}
        onReload={reload}
        onClose={() => {}}
      />
    </App>,
  );
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.click(dialog.getByRole("button", { name: "上移 乙项" }));
  fireEvent.click(dialog.getByRole("button", { name: "保存排序" }));
  const refresh = await dialog.findByRole("button", { name: "刷新最新顺序" });
  expect(dialog.getByRole("button", { name: "重置顺序" })).toHaveProperty("disabled", true);

  fireEvent.click(refresh);
  await dialog.findByText("读取失败");
  expect(dialog.getByRole("button", { name: "保存排序" })).toHaveProperty("disabled", true);
  expect(dialog.getByRole("button", { name: "下移 乙项" })).toHaveProperty("disabled", true);

  fireEvent.click(dialog.getByRole("button", { name: "重试" }));
  await waitFor(() =>
    expect(dialog.getByRole("button", { name: "上移 乙项" })).toHaveProperty("disabled", false),
  );
  expect(dialog.getByRole("button", { name: "保存排序" })).toHaveProperty("disabled", true);
});

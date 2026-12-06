import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { RowActions } from "../src/lib/row-actions";
import { chooseRowAction } from "./choose-option";

afterEach(cleanup);

it("正在提交的操作收入更多菜单后仍禁止重复触发", async () => {
  const submit = vi.fn();
  render(
    <RowActions
      label="后台任务"
      maxInline={1}
      items={[
        { label: "编辑", onClick: vi.fn() },
        { label: "启用", loading: true, onClick: submit },
      ]}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "后台任务的更多操作" }));
  const item = await screen.findByRole("menuitem", { name: "启用" });
  fireEvent.click(item);

  expect(submit).not.toHaveBeenCalled();
  expect(item.getAttribute("aria-disabled")).toBe("true");
});

it("操作项不超过默认上限时全部平铺展示为行内按钮并正常响应点击", () => {
  const onEdit = vi.fn();
  const onToggle = vi.fn();
  const onDelete = vi.fn();

  render(
    <RowActions
      label="示例条目"
      items={[
        { label: "编辑", onClick: onEdit },
        { label: "停用", destructive: true, onClick: onToggle },
        { label: "删除", destructive: true, separatorBefore: true, onClick: onDelete },
      ]}
    />,
  );

  const group = screen.getByRole("group", { name: "示例条目操作" });
  expect(within(group).queryByRole("button", { name: "示例条目的更多操作" })).toBeNull();
  fireEvent.click(within(group).getByRole("button", { name: "编辑" }));
  fireEvent.click(within(group).getByRole("button", { name: "停用" }));
  fireEvent.click(within(group).getByRole("button", { name: "删除" }));

  expect(onEdit).toHaveBeenCalledTimes(1);
  expect(onToggle).toHaveBeenCalledTimes(1);
  expect(onDelete).toHaveBeenCalledTimes(1);
});

it("禁用的行内按钮可读取禁用原因，悬停时显示提示", async () => {
  const onDelete = vi.fn();

  render(
    <RowActions
      label="启用站点"
      items={[
        { label: "编辑", onClick: vi.fn() },
        {
          label: "删除",
          destructive: true,
          separatorBefore: true,
          disabled: true,
          disabledReason: "请先停用后再删除",
          onClick: onDelete,
        },
      ]}
    />,
  );

  const group = screen.getByRole("group", { name: "启用站点操作" });
  const deleteButton = within(group).getByRole("button", {
    name: "删除",
    description: "请先停用后再删除",
  });
  expect(deleteButton).toHaveProperty("disabled", true);
  fireEvent.mouseOver(deleteButton);

  expect((await screen.findByRole("tooltip")).textContent).toBe("请先停用后再删除");
  expect(onDelete).not.toHaveBeenCalled();
});

it("操作项超出 maxInline 时前 maxInline - 1 项平铺，其余折叠进更多菜单并可触发回调", async () => {
  const onEdit = vi.fn();
  const onSync = vi.fn();
  const onPin = vi.fn();
  const onToggle = vi.fn();
  const onDelete = vi.fn();

  render(
    <RowActions
      label="超长任务"
      items={[
        { label: "编辑", onClick: onEdit },
        { label: "同步进度", onClick: onSync },
        { label: "置顶", onClick: onPin },
        { label: "停用", destructive: true, onClick: onToggle },
        { label: "删除", destructive: true, separatorBefore: true, onClick: onDelete },
      ]}
    />,
  );

  const group = screen.getByRole("group", { name: "超长任务操作" });
  expect(within(group).getByRole("button", { name: "编辑" })).toBeDefined();
  expect(within(group).getByRole("button", { name: "同步进度" })).toBeDefined();
  expect(within(group).getByRole("button", { name: "置顶" })).toBeDefined();
  expect(within(group).queryByRole("button", { name: "停用" })).toBeNull();
  expect(within(group).queryByRole("button", { name: "删除" })).toBeNull();

  const trigger = within(group).getByRole("button", { name: "超长任务的更多操作" });
  await chooseRowAction("删除", "超长任务");

  expect(onDelete).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(document.activeElement).toBe(trigger));
});

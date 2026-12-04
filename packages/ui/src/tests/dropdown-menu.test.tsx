import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button, DropdownMenu } from "../index";
import "../styles/globals.css";

afterEach(cleanup);

it("通过键盘执行菜单操作后收起菜单并恢复焦点", async () => {
  const archive = vi.fn();
  render(
    <DropdownMenu
      trigger={<Button>更多操作</Button>}
      items={[
        { label: "查看", onClick: vi.fn() },
        { label: "归档", destructive: true, separatorBefore: true, onClick: archive },
      ]}
    />,
  );
  const trigger = page.getByRole("button", { name: "更多操作" });

  await userEvent.tab();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(page.getByRole("menuitem", { name: "查看" })).toHaveFocus();
  await userEvent.keyboard("{End}{Enter}");

  expect(archive).toHaveBeenCalledTimes(1);
  await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
  await expect.element(trigger).toHaveFocus();
});

import { cleanup, render } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Select } from "../index";
import "../styles/globals.css";

afterEach(cleanup);
const options = [
  { value: "", label: "全部" },
  { value: "published", label: "已发布" },
  { value: "draft", label: "草稿", disabled: true },
];

function StatusSelect({ initial = "" }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <Select
      aria-label="状态"
      name="status"
      value={value}
      onValueChange={setValue}
      options={options}
    />
  );
}

it("键盘展开单选框可用方向键选择，回显已选标签并返回触发器", async () => {
  render(<StatusSelect />);
  const trigger = page.getByRole("combobox", { name: "状态" });

  await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  await expect
    .element(page.getByRole("option", { name: "草稿" }))
    .toHaveAttribute("aria-disabled", "true");
  await userEvent.keyboard("{Home}{ArrowDown}");
  await expect.element(page.getByRole("option", { name: "已发布" })).toHaveFocus();
  await userEvent.keyboard("{Enter}");

  await expect.element(trigger).toHaveTextContent("已发布");
  await expect.element(trigger).toHaveFocus();
  await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
});

it("选择空值项后重新打开列表可读到选中状态", async () => {
  render(<StatusSelect initial="published" />);
  const trigger = page.getByRole("combobox", { name: "状态" });

  await trigger.click();
  await page.getByRole("option", { name: "全部" }).click();
  await expect.element(trigger).toHaveTextContent("全部");
  await trigger.click();

  await expect
    .element(page.getByRole("option", { name: "全部" }))
    .toHaveAttribute("aria-selected", "true");
});

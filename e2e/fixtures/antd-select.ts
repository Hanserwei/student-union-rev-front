import type { Locator, Page } from "@playwright/test";

/**
 * 定位 Ant Design `Select` 容器节点（其内部 `<input role="combobox">` 与已选文本节点为兄弟关系）。
 */
export function antdSelect(scope: Page | Locator, name: string): Locator {
  return scope.locator(".ant-select", { has: scope.getByRole("combobox", { name }) });
}

/**
 * 打开 Ant Design `Select` 下拉面板并点选匹配文案的选项。
 *
 * Ant Design v6 实际可交互选项渲染在可见 `.ant-select-dropdown` 浮层的 `.ant-select-item-option` 中，
 * 而 combobox 内部隐藏的 `listbox` 仅为虚拟无障碍镜像，不能直接点选全部项。
 */
export async function pickAntdSelectOption(
  page: Page,
  scope: Page | Locator,
  name: string,
  option: string | RegExp,
): Promise<void> {
  await scope.getByRole("combobox", { name }).click();
  const dropdown = page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden)");
  const item =
    typeof option === "string"
      ? dropdown.locator(`.ant-select-item-option[title="${option}"]`)
      : dropdown.locator(".ant-select-item-option").filter({ hasText: option }).first();
  await item.click();
}

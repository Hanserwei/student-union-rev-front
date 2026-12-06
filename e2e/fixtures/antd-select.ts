import { expect, type Locator, type Page } from "@playwright/test";

/** 用组合框的活动选项确认键盘焦点，虚拟列表和普通列表遵循同一套 ARIA 契约。 */
export async function pickAntdSelectOption(
  page: Page,
  scope: Page | Locator,
  name: string,
  option: string | RegExp,
): Promise<void> {
  const trigger = scope.getByRole("combobox", { name });
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  const visited = new Set<string>();
  const matches = page.getByRole("option", { name: option, exact: true });
  while (true) {
    await trigger.press("ArrowDown");
    const activeId = await trigger.getAttribute("aria-activedescendant");
    if (!activeId || visited.has(activeId)) throw new Error(`「${name}」中找不到「${option}」`);
    if (await matches.evaluateAll((items, id) => items.some((item) => item.id === id), activeId)) {
      await trigger.press("Enter");
      return;
    }
    visited.add(activeId);
  }
}

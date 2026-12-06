import { fireEvent, screen, waitFor, within } from "@testing-library/react";

async function openOptions(label: string): Promise<{ trigger: HTMLElement; list: HTMLElement }> {
  const trigger = await screen.findByRole("combobox", { name: label });
  fireEvent.mouseDown(trigger);
  fireEvent.click(trigger);
  const list = await waitFor(() => {
    const element = document.getElementById(trigger.getAttribute("aria-controls") ?? "");
    if (
      trigger.getAttribute("aria-expanded") !== "true" ||
      element?.getAttribute("role") !== "listbox"
    ) {
      throw new Error(`等待打开「${label}」的选项`);
    }
    return element;
  });
  return { trigger, list };
}

/** 虚拟列表只暴露活动项附近的无障碍选项，使用方向键遍历，再用 Enter 选定。 */
export async function chooseOption(label: string, choice: string): Promise<void> {
  const { trigger, list } = await openOptions(label);
  const visited = new Set<string>();
  while (true) {
    fireEvent.keyDown(trigger, { key: "ArrowDown", which: 40, keyCode: 40 });
    const activeId = trigger.getAttribute("aria-activedescendant");
    if (!activeId || visited.has(activeId)) throw new Error(`「${label}」中找不到「${choice}」`);
    if (within(list).queryByRole("option", { name: choice })?.id === activeId) {
      fireEvent.keyDown(trigger, { key: "Enter", which: 13, keyCode: 13 });
      return;
    }
    visited.add(activeId);
  }
}

export async function expectSelectedOption(label: string, choice: string): Promise<void> {
  const { trigger, list } = await openOptions(label);
  await within(list).findByRole("option", { name: choice, selected: true });
  fireEvent.keyDown(trigger, { key: "Escape", which: 27, keyCode: 27 });
}

/**
 * 打开表格行末的 `RowActions` 更多操作菜单并点击指定菜单项。
 */
export async function chooseRowAction(label: string): Promise<void> {
  const trigger = await screen.findByRole("button", { name: /的更多操作$/ });
  fireEvent.click(trigger);
  fireEvent.click(await screen.findByRole("menuitem", { name: label }));
}

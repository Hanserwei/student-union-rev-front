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
      // Select 会忽略长按 Enter 的重复触发，释放按键后才能再次选择同一控件。
      fireEvent.keyUp(trigger, { key: "Enter", which: 13, keyCode: 13 });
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

function findVisibleMenuItem(label: string): HTMLElement | undefined {
  return screen
    .queryAllByRole("menuitem", { name: label })
    .find((el) => !el.closest('.ant-dropdown-hidden, [class*="-leave"]'));
}

async function findRowActionGroup(rowLabel?: string): Promise<HTMLElement> {
  return screen.findByRole("group", {
    name: rowLabel ? `${rowLabel}操作` : /操作$/,
  });
}

/**
 * 打开表格行末 `RowActions` 的「更多」下拉菜单（仅操作项超出 `maxInline` 折叠时存在）。
 */
export async function openRowActions(rowLabel?: string): Promise<HTMLElement> {
  const trigger = await screen.findByRole("button", {
    name: rowLabel ? `${rowLabel}的更多操作` : /的更多操作$/,
  });
  fireEvent.click(trigger);
  return trigger;
}

/**
 * 触发指定行的操作项：优先直接点击行内平铺按钮，若该项位于「更多」下拉菜单则先展开再点击。
 */
export async function chooseRowAction(label: string, rowLabel?: string): Promise<void> {
  const group = await findRowActionGroup(rowLabel);
  const inlineButton = within(group).queryByRole("button", { name: label });
  if (inlineButton) {
    fireEvent.click(inlineButton);
    return;
  }
  await openRowActions(rowLabel);
  const item = await waitFor(() => {
    const found = findVisibleMenuItem(label);
    if (!found) throw new Error(`等待打开菜单项「${label}」`);
    return found;
  });
  fireEvent.click(item);
}

/**
 * 断言指定行的操作项处于禁用状态：兼容行内平铺按钮与「更多」下拉菜单中的操作项。
 */
export async function expectRowActionDisabled(label: string, rowLabel?: string): Promise<void> {
  const group = await findRowActionGroup(rowLabel);
  const inlineButton = within(group).queryByRole("button", { name: label });
  if (inlineButton) {
    if (!(inlineButton instanceof HTMLButtonElement) || !inlineButton.disabled) {
      throw new Error(`期望操作按钮「${label}」处于禁用状态`);
    }
    return;
  }
  const trigger = await openRowActions(rowLabel);
  const item = await waitFor(() => {
    const found = findVisibleMenuItem(label);
    if (!found) throw new Error(`等待打开菜单项「${label}」`);
    return found;
  });
  if (item.getAttribute("aria-disabled") !== "true") {
    throw new Error(`期望菜单项「${label}」处于禁用状态`);
  }
  fireEvent.click(trigger);
  await waitFor(() => {
    if (findVisibleMenuItem(label)) {
      throw new Error(`等待关闭菜单项「${label}」`);
    }
  });
}

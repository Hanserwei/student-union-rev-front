import { fireEvent, screen, waitFor } from "@testing-library/react";

/**
 * 在 Ant Design v6 `Select` 中按标签定位控件并选择目标选项。
 *
 * Ant Design `Select` 在弹窗内同时维护无障碍虚拟 `listbox` 与可见的 `.ant-select-item-option`
 * 节点；点击事件绑定在可见选项节点上，因此需优先定位当前可见下拉层中匹配的选项。
 */
export async function chooseOption(label: string, choice: string): Promise<void> {
  const trigger = await screen.findByRole("combobox", { name: label });
  fireEvent.mouseDown(trigger);
  fireEvent.click(trigger);

  const option = await waitFor(() => {
    const visibleOptions = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option",
      ),
    );
    const matched = visibleOptions.find(
      (node) => node.getAttribute("title") === choice || node.textContent?.trim() === choice,
    );
    if (!matched) throw new Error(`未找到选项：${choice}`);
    return matched;
  });

  fireEvent.mouseDown(option);
  fireEvent.click(option);
}

/**
 * 读取 Ant Design v6 `Select` 当前已选中的展示文案。
 *
 * Ant Design `Select` 将 `role="combobox"` 放在只读/搜索 `<input>` 上，其自身 `textContent` 恒为空，
 * 实际展示文本渲染在同容器内的 `.ant-select-content-value` / `.ant-select-selection-item` 中。
 */
export function selectedOptionText(label: string): string {
  const trigger = screen.getByRole("combobox", { name: label });
  const container = trigger.closest(".ant-select");
  const display = container?.querySelector(".ant-select-content-value, .ant-select-selection-item");
  return (display ?? container ?? trigger).textContent?.trim() ?? "";
}

/**
 * 打开表格行末的 `RowActions` 更多操作菜单并点击指定菜单项。
 */
export async function chooseRowAction(label: string): Promise<void> {
  const trigger = await screen.findByRole("button", { name: /的更多操作$/ });
  fireEvent.click(trigger);
  fireEvent.click(await screen.findByRole("menuitem", { name: label }));
}

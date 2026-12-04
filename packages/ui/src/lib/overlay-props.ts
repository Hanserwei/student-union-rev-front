import type { Popover } from "@base-ui/react/popover";
import type { ComponentProps, ReactElement, ReactNode } from "react";

/** 单选项使用稳定且唯一的字符串值。空字符串可作为“全部”或“清空”选项。 */
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean | undefined;
}

/** 受控单选器将标签、焦点和校验属性关联到触发按钮；name 用于原生表单提交。 */
export interface SelectProps
  extends Omit<ComponentProps<"button">, "children" | "onChange" | "value" | "type"> {
  value: string;
  options: readonly SelectOption[];
  onValueChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
}

/** 浮层正文支持 Base UI 焦点管理，可指定首选方位，空间不足时自动避让。 */
export type PopoverContentProps = ComponentProps<typeof Popover.Popup> &
  Pick<ComponentProps<typeof Popover.Positioner>, "align" | "side" | "sideOffset">;

/** 单个菜单动作以唯一标签标识，可提供图标、分隔线、禁用和危险状态。 */
export interface DropdownMenuItem {
  label: string;
  onClick: () => void;
  icon?: ReactNode;
  disabled?: boolean | undefined;
  destructive?: boolean | undefined;
  separatorBefore?: boolean | undefined;
}

/** trigger 必须是可聚焦并透传 ref 的按钮，菜单关闭后可恢复键盘焦点。 */
export interface DropdownMenuProps {
  trigger: ReactElement;
  items: readonly DropdownMenuItem[];
}

/** 提示文字描述可聚焦的触发元素，在鼠标悬停或键盘聚焦时显示。 */
export interface TooltipProps {
  trigger: ReactElement;
  children: ReactNode;
}

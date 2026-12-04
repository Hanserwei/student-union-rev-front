import type { Button as BaseButton } from "@base-ui/react/button";
import type { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import type { Dialog as BaseDialog } from "@base-ui/react/dialog";
import type { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import type { Input as BaseInput } from "@base-ui/react/input";
import type { Switch as BaseSwitch } from "@base-ui/react/switch";
import type { useRender } from "@base-ui/react/use-render";
import type { ComponentProps } from "react";

/** 可替换原生标签。仅用图标时需指定可访问名称。 */
export type ButtonProps = ComponentProps<typeof BaseButton> & {
  variant?: "default" | "outline" | "ghost" | "destructive";
  size?: "default" | "sm" | "icon";
};

/** 沿用 Base UI 的原生输入、Field 上下文、ref 和 render 组合契约。 */
export type InputProps = ComponentProps<typeof BaseInput>;

/** 角标支持 render 替换默认 span；变体仅表达视觉强调程度。 */
export type BadgeProps = useRender.ComponentProps<"span"> & {
  variant?: "default" | "secondary" | "outline" | "success" | "warning" | "info" | "destructive";
};

/** 卡片容器接受原生 div 属性和 React 19 ref。 */
export type CardProps = ComponentProps<"div">;

/** 骨架块仅表达布局，读屏加载状态应由上层容器维护。 */
export type SkeletonProps = ComponentProps<"div">;

/** 弹窗正文支持 Base UI 的焦点控制；应包含 DialogTitle 或提供 aria-label。 */
export type DialogContentProps = ComponentProps<typeof BaseDialog.Popup> & {
  /** 自定义头部已有关闭按钮时可隐藏右上角入口。 */
  showCloseButton?: boolean;
};

/** 底部抽屉使用 Base UI 的焦点与手势模型；应为面板提供可访问标题。 */
export type DrawerContentProps = ComponentProps<typeof BaseDrawer.Popup>;

/** 标签的 htmlFor 应与目标控件的 id 一致。 */
export type LabelProps = ComponentProps<"label">;

/** 多行文本输入保留原生长度、自动完成与可访问性属性。 */
export type TextareaProps = ComponentProps<"textarea">;

/** 提示文字通过 id 与字段的 aria-describedby 关联。 */
export type FieldErrorProps = ComponentProps<"p">;

/** 开关接受 Base UI 的受控值、表单名称与键盘交互属性。 */
export type SwitchProps = ComponentProps<typeof BaseSwitch.Root>;

/** 独立勾选控件支持 Base UI 的受控状态、键盘激活与 render 组合。 */
export type CheckboxProps = ComponentProps<typeof BaseCheckbox.Root>;

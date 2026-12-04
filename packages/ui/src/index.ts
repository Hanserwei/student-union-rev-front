import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";

export { Badge } from "./components/ui/badge";
export { Button } from "./components/ui/button";
export { Calendar } from "./components/ui/calendar";
export { Card } from "./components/ui/card";
export { Checkbox } from "./components/ui/checkbox";
export { DatePicker } from "./components/ui/date-picker";
export { DateTimePicker } from "./components/ui/date-time-picker";
export { DialogContent } from "./components/ui/dialog-content";
export { DrawerContent } from "./components/ui/drawer-content";
export { DropdownMenu } from "./components/ui/dropdown-menu";
export { FieldError } from "./components/ui/field-error";
export { Input } from "./components/ui/input";
export { Label } from "./components/ui/label";
export { Popover, PopoverContent, PopoverTrigger } from "./components/ui/popover";
export { Select } from "./components/ui/select";
export { Skeleton } from "./components/ui/skeleton";
export { Toaster, type ToasterProps } from "./components/ui/sonner";
export { Switch } from "./components/ui/switch";
export { Textarea } from "./components/ui/textarea";
export { Tooltip } from "./components/ui/tooltip";
export type {
  BadgeProps,
  ButtonProps,
  CardProps,
  CheckboxProps,
  DialogContentProps,
  DrawerContentProps,
  FieldErrorProps,
  InputProps,
  LabelProps,
  SkeletonProps,
  SwitchProps,
  TextareaProps,
} from "./lib/component-props";
export type { CalendarProps, DatePickerProps, DateTimePickerProps } from "./lib/date-picker-props";
export type {
  DropdownMenuItem,
  DropdownMenuProps,
  PopoverContentProps,
  SelectOption,
  SelectProps,
  TooltipProps,
} from "./lib/overlay-props";

/** 弹窗状态根，支持受控与非受控模式。 */
export const Dialog = DialogPrimitive.Root;
/** 触发器负责建立焦点返回目标，可通过 render 组合共享按钮。 */
export const DialogTrigger = DialogPrimitive.Trigger;
/** 标题自动关联弹窗的可访问名称。 */
export const DialogTitle = DialogPrimitive.Title;
/** 说明文本自动与弹窗的 aria-describedby 关联。 */
export const DialogDescription = DialogPrimitive.Description;
/** 关闭当前弹窗并交由 Base UI 恢复焦点。 */
export const DialogClose = DialogPrimitive.Close;

/** 抽屉状态根，可配置滑动方向，默认向下滑动关闭。 */
export const Drawer = DrawerPrimitive.Root;
/** 抽屉触发器支持 render 组合与原生键盘激活。 */
export const DrawerTrigger = DrawerPrimitive.Trigger;
/** 为抽屉提供可访问名称。 */
export const DrawerTitle = DrawerPrimitive.Title;
/** 为抽屉关联可访问说明。 */
export const DrawerDescription = DrawerPrimitive.Description;
/** 关闭当前抽屉并将焦点还给触发器。 */
export const DrawerClose = DrawerPrimitive.Close;

/** 分段导航状态根，支持通过 value 与 URL 同步。 */
export const Tabs = TabsPrimitive.Root;
/** 标签列表管理方向键和焦点移动。 */
export { TabsList } from "./components/ui/tabs-list";
/** 单个标签以 value 与内容面板配对，支持 render 组合。 */
export { TabsTab } from "./components/ui/tabs-tab";
/** 仅挂载当前激活标签对应的内容。 */
export const TabsPanel = TabsPrimitive.Panel;
/** 折叠组状态根，支持通过 value 恢复展开项。 */
export const Accordion = AccordionPrimitive.Root;
/** 每项使用稳定的 value，便于定位与分享。 */
export { AccordionItem } from "./components/ui/accordion-item";
/** 标题包裹触发器，保留语义层级。 */
export const AccordionHeader = AccordionPrimitive.Header;
/** 展开按钮自动关联内容与键盘行为。 */
export { AccordionTrigger } from "./components/ui/accordion-trigger";
/** 与同一项的展开按钮关联的内容区。 */
export const AccordionPanel = AccordionPrimitive.Panel;

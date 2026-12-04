import type { ComponentProps } from "react";
import type { Matcher } from "react-day-picker";

/** 单选日历的 Date 代表指定时区中的自然日，键盘与指针共用同一选中回调。 */
export interface CalendarProps {
  selected?: Date | undefined;
  onSelect: (date: Date) => void;
  timeZone?: "UTC" | "local" | undefined;
  disabled?: Matcher | Matcher[] | undefined;
  className?: string | undefined;
}

/** 受控自然日字段使用 YYYY-MM-DD，清空返回空串。commitOnBlur 只在合法输入完成时提交，适用于 URL 筛选。 */
export interface DatePickerProps
  extends Omit<
    ComponentProps<"input">,
    "type" | "value" | "defaultValue" | "onChange" | "children" | "size"
  > {
  value: string;
  onValueChange: (value: string) => void;
  timeZone?: "UTC" | "local" | undefined;
  commitOnBlur?: boolean | undefined;
}

/** 无时区后缀的墙钟日期时间，支持分钟及可选的秒、毫秒。timeZone 决定快捷操作与日历的时区。 */
export type DateTimePickerProps = DatePickerProps;

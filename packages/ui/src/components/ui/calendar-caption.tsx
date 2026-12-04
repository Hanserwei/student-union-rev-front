import { setMonth, setYear } from "date-fns";
import type { ReactElement } from "react";
import { type MonthCaptionProps, useDayPicker } from "react-day-picker";
import { Select } from "./select";

const months = Array.from({ length: 12 }, (_, index) => ({
  value: String(index),
  label: `${index + 1}月`,
}));

export function CalendarCaption({
  calendarMonth,
  className,
  children,
}: MonthCaptionProps): ReactElement {
  const { goToMonth } = useDayPicker();
  const date = calendarMonth.date;
  const year = date.getFullYear();
  // 快选范围随正在浏览的年份移动，键盘输入的远期日期和既有历史值同样可以继续翻页。
  const firstYear = Math.max(1, year - 50);
  const years = Array.from({ length: Math.min(9999, year + 50) - firstYear + 1 }, (_, index) => {
    const value = String(firstYear + index);
    return { value, label: `${value}年` };
  });
  return (
    <div className={className}>
      <span className="sr-only">{children}</span>
      <Select
        aria-label="选择年份"
        value={String(year)}
        options={years}
        className="w-auto gap-1 border-transparent bg-transparent px-2 text-sm shadow-none"
        onValueChange={(value) => goToMonth(setYear(date, Number(value)))}
      />
      <Select
        aria-label="选择月份"
        value={String(date.getMonth())}
        options={months}
        className="w-auto gap-1 border-transparent bg-transparent px-2 text-sm shadow-none"
        onValueChange={(value) => goToMonth(setMonth(date, Number(value)))}
      />
    </div>
  );
}

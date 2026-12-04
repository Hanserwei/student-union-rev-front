import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactElement } from "react";
import { type ChevronProps, DayPicker } from "react-day-picker";
import { zhCN } from "react-day-picker/locale/zh-CN";
import type { CalendarProps } from "../../lib/date-picker-props";
import { cn } from "../../lib/utils";
import { CalendarCaption } from "./calendar-caption";

const navButton =
  "absolute top-0 grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-ring aria-disabled:opacity-40 md:compact:size-8";
function CalendarChevron({ orientation }: ChevronProps): ReactElement {
  const Icon = orientation === "left" ? ChevronLeft : ChevronRight;
  return <Icon aria-hidden size={17} />;
}

/** 中文单选日历支持方向键逐日移动、箭头翻月及年月快选；today 和选中态按同一时区渲染。 */
export function Calendar({
  selected,
  onSelect,
  timeZone = "local",
  disabled,
  className,
}: CalendarProps): ReactElement {
  return (
    <DayPicker
      data-slot="calendar"
      mode="single"
      required
      selected={selected}
      onSelect={onSelect}
      {...(selected && { defaultMonth: selected })}
      timeZone={timeZone === "UTC" ? "UTC" : undefined}
      disabled={disabled}
      locale={zhCN}
      showOutsideDays
      navLayout="around"
      className={cn("w-77 max-w-full text-sm tabular-nums md:compact:w-60", className)}
      classNames={{
        month: "relative",
        month_caption:
          "mx-11 mb-1 flex h-11 items-center justify-center gap-1 md:compact:mx-8 md:compact:h-8",
        button_previous: cn(navButton, "left-0"),
        button_next: cn(navButton, "right-0"),
        month_grid: "w-full table-fixed border-collapse",
        weekday: "py-2 text-center text-xs font-medium text-muted-foreground",
        day: "group p-0 text-center",
        day_button:
          "mx-auto grid size-11 place-items-center rounded-lg transition-colors hover:bg-accent focus-visible:relative focus-visible:ring-3 focus-visible:ring-ring/25 focus-visible:outline-1 focus-visible:outline-ring group-data-outside:text-muted-foreground group-data-today:inset-ring-1 group-data-today:inset-ring-primary/65 group-data-selected:bg-primary group-data-selected:font-semibold group-data-selected:text-primary-foreground disabled:opacity-40 md:compact:size-8",
      }}
      components={{ Chevron: CalendarChevron, MonthCaption: CalendarCaption }}
    />
  );
}

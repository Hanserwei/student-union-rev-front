import { format, subDays } from "date-fns";
import { CalendarDays } from "lucide-react";
import { type ReactElement, useId, useState } from "react";
import type { DatePickerProps } from "../../lib/date-picker-props";
import {
  calendarDate,
  clockInZone,
  displayPickerValue,
  type PickerKind,
  validPickerValue,
} from "../../lib/picker-dates";
import { cn } from "../../lib/utils";
import { Button } from "./button";
import { Calendar } from "./calendar";
import { Input } from "./input";
import { PickerTimeControls } from "./picker-time-controls";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

export function PickerField({
  kind,
  value,
  onValueChange,
  timeZone = "local",
  commitOnBlur = false,
  className,
  disabled,
  readOnly,
  onBlur,
  onKeyDown,
  placeholder,
  "aria-invalid": invalid,
  "aria-describedby": describedBy,
  ...inputProps
}: DatePickerProps & { kind: PickerKind }): ReactElement {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<{ source: string; text: string }>();
  const errorId = useId();
  const zoneId = useId();
  const text = commitOnBlur && draft?.source === value ? draft.text : value;
  const dateTime = kind === "dateTime";
  const valid = text === "" || validPickerValue(text, kind, timeZone);
  const selected = calendarDate(text, timeZone);
  const clock = valid && text && dateTime ? text.slice(11) : "00:00";
  const dateLabel = dateTime ? "日期时间" : "日期";
  const example = dateTime ? "YYYY-MM-DDTHH:mm" : "YYYY-MM-DD";
  const zoneLabel = timeZone === "UTC" ? "UTC" : "本地时间";

  function choose(next: string, close = true): void {
    setDraft(undefined);
    onValueChange(next);
    if (close) setOpen(false);
  }
  function commit(): void {
    if (commitOnBlur && draft?.source === value && valid) {
      setDraft(undefined);
      if (text !== value) onValueChange(text);
    }
  }
  function changeTime(next: string): void {
    choose(`${format(selected ?? clockInZone(timeZone), "yyyy-MM-dd")}T${next}`, false);
  }

  return (
    <div
      data-slot={dateTime ? "date-time-picker" : "date-picker"}
      className={cn("grid min-w-0 gap-1", className)}
    >
      <div className="relative flex items-center">
        <Input
          {...inputProps}
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={text}
          disabled={disabled}
          readOnly={readOnly}
          placeholder={placeholder ?? example}
          aria-invalid={!valid || invalid}
          aria-describedby={
            [describedBy, dateTime && zoneId, !valid && errorId].filter(Boolean).join(" ") ||
            undefined
          }
          className={cn(
            "peer min-h-11 pe-11 tabular-nums md:min-h-(--control-height)",
            valid && text && "text-transparent focus:text-foreground",
          )}
          onChange={(event) => {
            const next = event.currentTarget.value;
            if (commitOnBlur) setDraft({ source: value, text: next });
            else onValueChange(next);
          }}
          onBlur={(event) => {
            commit();
            onBlur?.(event);
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented) return;
            if (event.key === "Enter" && commitOnBlur) {
              event.preventDefault();
              commit();
            } else if (event.key === "Escape" && commitOnBlur) {
              setDraft(undefined);
            }
          }}
        />
        {valid && text && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-3 truncate pe-8 text-base tabular-nums peer-focus:invisible peer-disabled:opacity-50 md:text-sm"
          >
            {displayPickerValue(text, kind, timeZone)}
          </span>
        )}
        <Popover open={open && !disabled && !readOnly} onOpenChange={setOpen}>
          <PopoverTrigger
            render={<Button type="button" size="icon" variant="ghost" />}
            disabled={disabled || readOnly}
            aria-label={`选择${dateLabel}`}
            className="absolute end-px size-11 text-muted-foreground hover:text-foreground md:compact:size-8"
          >
            <CalendarDays aria-hidden size={17} />
          </PopoverTrigger>
          <PopoverContent
            align="end"
            aria-label={`选择${dateLabel}`}
            className="grid w-83.5 gap-2 p-2.5 md:compact:w-65"
          >
            <Calendar
              selected={selected}
              timeZone={timeZone}
              onSelect={(date) =>
                choose(format(date, "yyyy-MM-dd") + (dateTime ? `T${clock}` : ""), !dateTime)
              }
            />
            {dateTime && (
              <PickerTimeControls label={zoneLabel} clock={clock} onChange={changeTime} />
            )}
            <div className="flex items-center gap-2 border-t border-border/70 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  choose(
                    format(clockInZone(timeZone), dateTime ? "yyyy-MM-dd'T'HH:mm" : "yyyy-MM-dd"),
                  )
                }
              >
                {dateTime ? "此刻" : "今天"}
              </Button>
              {!dateTime && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => choose(format(subDays(clockInZone(timeZone), 1), "yyyy-MM-dd"))}
                >
                  昨天
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="ms-auto"
                onClick={() => choose("")}
              >
                清除
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
      {dateTime && (
        <span id={zoneId} className="sr-only">
          {zoneLabel}
        </span>
      )}
      {!valid && (
        <span id={errorId} className="text-xs text-destructive">
          请输入有效{dateLabel}，格式为 {example}
        </span>
      )}
    </div>
  );
}

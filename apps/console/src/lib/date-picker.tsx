import { DatePicker } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/zh-cn";
import utc from "dayjs/plugin/utc";
import { type ReactElement, useRef, useState } from "react";

// 启用 UTC 插件并固定中文环境；UTC 墙钟时间必须通过 dayjs.utc 解析与格式化，避免宿主时区或夏令时偏移。
dayjs.extend(utc);
dayjs.locale("zh-cn");

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATETIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/;

const DATETIME_FORMATS = [
  "YYYY-MM-DDTHH:mm:ss.SSS",
  "YYYY-MM-DDTHH:mm:ss",
  "YYYY-MM-DDTHH:mm",
  "YYYY-MM-DD HH:mm:ss.SSS",
  "YYYY-MM-DD HH:mm:ss",
  "YYYY-MM-DD HH:mm",
];

export interface ConsoleDatePickerProps {
  id?: string | undefined;
  name?: string | undefined;
  value: string;
  onValueChange: (value: string) => void;
  timeZone: "UTC" | "local";
  dateOnly?: boolean | undefined;
  commitOnBlur?: boolean | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  placeholder?: string | undefined;
  status?: "error" | "warning" | undefined;
  className?: string | undefined;
  onBlur?: (() => void) | undefined;
  "aria-invalid"?: boolean | undefined;
  "aria-describedby"?: string | undefined;
}

/**
 * 严格按指定时区解析无偏移墙钟字符串（`YYYY-MM-DD` 或 `YYYY-MM-DDTHH:mm[:ss[.SSS]]`）。
 *
 * 拒绝 `0000` 年与非法自然日（如 `2026-02-30` 自动顺延）；UTC 模式始终通过 `dayjs.utc` 构造，
 * 避免浏览器本地时区或夏令时跳变改写绝对时间边界，同时完整保留 3 位毫秒精度。
 */
function parseWallClock(raw: string, timeZone: "UTC" | "local", dateOnly: boolean): Dayjs | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (dateOnly) {
    const match = DATE_PATTERN.exec(trimmed);
    if (!match) return null;
    const [, year, month, day] = match;
    if (!year || year === "0000" || !month || !day) return null;
    const iso = `${year}-${month}-${day}T00:00:00.000`;
    const parsed = timeZone === "UTC" ? dayjs.utc(iso) : dayjs(iso);
    if (!parsed.isValid() || parsed.format("YYYY-MM-DD") !== `${year}-${month}-${day}`) return null;
    return parsed;
  }

  const match = DATETIME_PATTERN.exec(trimmed);
  if (!match) return null;
  const [, year, month, day, hour, minute, second, millisecond] = match;
  if (!year || year === "0000" || !month || !day || !hour || !minute) return null;

  const hh = Number(hour);
  const mm = Number(minute);
  const ss = second ? Number(second) : 0;
  if (hh > 23 || mm > 59 || ss > 59) return null;

  const secPart = second ?? "00";
  const msPart = (millisecond ?? "000").padEnd(3, "0");
  const iso = `${year}-${month}-${day}T${hour}:${minute}:${secPart}.${msPart}`;
  const parsed = timeZone === "UTC" ? dayjs.utc(iso) : dayjs(iso);
  if (
    !parsed.isValid() ||
    parsed.format("YYYY-MM-DD") !== `${year}-${month}-${day}` ||
    parsed.format("HH:mm:ss.SSS") !== `${hour}:${minute}:${secPart}.${msPart}`
  ) {
    return null;
  }
  return parsed;
}

/**
 * 将 DatePicker 选中的 Dayjs 转为墙钟字符串。
 *
 * 日历面板仅提供到秒级选择，且 `@rc-component/picker` 默认按 `millisecondStep = 100` 对齐毫秒；
 * 若用户修改日期或时分秒且原值带毫秒，此处保留原有毫秒位，避免无意清零或被对齐截断。
 */
function formatPickedValue(picked: Dayjs, dateOnly: boolean, previous: Dayjs | null): string {
  if (dateOnly) return picked.format("YYYY-MM-DD");
  const snappedMs = previous ? Math.floor(previous.millisecond() / 100) * 100 : 0;
  const preservedMs =
    previous &&
    previous.millisecond() !== 0 &&
    (picked.millisecond() === 0 || picked.millisecond() === snappedMs)
      ? picked.millisecond(previous.millisecond())
      : picked;
  return preservedMs.format("YYYY-MM-DDTHH:mm:ss.SSS");
}

/**
 * B 端统一日期与日期时间选择器（基于 Ant Design v6 `DatePicker` + `dayjs/plugin/utc`）。
 *
 * 兼容日历面板点选与直接输入/粘贴 ISO 墙钟字符串，确保 UTC 字段绝不受本地时区偏移影响，
 * 并通过 `commitOnBlur` 支持 URL 筛选栏在输入完成后再提交变更。
 */
export function ConsoleDatePicker({
  id,
  name,
  value,
  onValueChange,
  timeZone,
  dateOnly = false,
  commitOnBlur = false,
  disabled,
  readOnly,
  placeholder,
  status,
  className,
  onBlur,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: ConsoleDatePickerProps): ReactElement {
  const [draft, setDraft] = useState<{ source: string; text: string }>();
  // 标记当前事件源为直接输入/粘贴，避免 rc-picker 内部按本地时区二次解析覆盖严格墙钟解析结果。
  const typingRef = useRef(false);

  const activeText = commitOnBlur && draft?.source === value ? draft.text : value;
  const parsed = parseWallClock(activeText, timeZone, dateOnly);
  const hasInvalidDraft = activeText.trim() !== "" && !parsed;

  function commitDraft(): void {
    if (!commitOnBlur || draft?.source !== value) return;
    const raw = draft.text.trim();
    if (raw === "") {
      setDraft(undefined);
      if (value !== "") onValueChange("");
      return;
    }
    const valid = parseWallClock(raw, timeZone, dateOnly);
    if (valid) {
      setDraft(undefined);
      const normalized = valid.format(dateOnly ? "YYYY-MM-DD" : "YYYY-MM-DDTHH:mm:ss.SSS");
      if (normalized !== value) onValueChange(normalized);
    }
  }

  // UTC 模式下提供基于 dayjs.utc() 的快捷预设，防止点击默认“此刻/今天”落入浏览器本地时区。
  const utcPresets =
    timeZone === "UTC"
      ? [
          {
            label: dateOnly ? "今天 (UTC)" : "此刻 (UTC)",
            value: dayjs.utc(),
          },
        ]
      : undefined;

  return (
    <div
      className={className}
      onChangeCapture={(event) => {
        if (!(event.target instanceof HTMLInputElement)) return;
        const raw = event.target.value;
        typingRef.current = true;
        queueMicrotask(() => {
          typingRef.current = false;
        });

        if (commitOnBlur) {
          setDraft({ source: value, text: raw });
          return;
        }
        if (raw.trim() === "") {
          onValueChange("");
          return;
        }
        const strictParsed = parseWallClock(raw, timeZone, dateOnly);
        if (strictParsed) {
          onValueChange(strictParsed.format(dateOnly ? "YYYY-MM-DD" : "YYYY-MM-DDTHH:mm:ss.SSS"));
        } else {
          // 透传未完成或非法输入给 TanStack Form + Zod，避免提交时静默沿用旧合法值。
          onValueChange(raw);
        }
      }}
      onKeyDownCapture={(event) => {
        if (!commitOnBlur) return;
        if (event.key === "Enter") {
          commitDraft();
        } else if (event.key === "Escape") {
          setDraft(undefined);
        }
      }}
    >
      <DatePicker
        {...(id !== undefined ? { id } : {})}
        {...(name !== undefined ? { name } : {})}
        className="w-full"
        value={parsed}
        showTime={dateOnly ? false : { format: "HH:mm:ss" }}
        showNow={timeZone === "local"}
        {...(utcPresets !== undefined ? { presets: utcPresets } : {})}
        needConfirm={false}
        format={dateOnly ? "YYYY-MM-DD" : DATETIME_FORMATS}
        placeholder={placeholder ?? (dateOnly ? "YYYY-MM-DD" : "YYYY-MM-DDTHH:mm:ss")}
        disabled={Boolean(disabled)}
        inputReadOnly={Boolean(readOnly)}
        {...(readOnly ? { open: false } : {})}
        allowClear={!disabled && !readOnly}
        status={status ?? (hasInvalidDraft || ariaInvalid ? "error" : "")}
        aria-invalid={Boolean(hasInvalidDraft || ariaInvalid)}
        {...(ariaDescribedBy !== undefined ? { "aria-describedby": ariaDescribedBy } : {})}
        onChange={(next) => {
          if (typingRef.current) return;
          setDraft(undefined);
          if (!next) {
            onValueChange("");
            return;
          }
          onValueChange(formatPickedValue(next, dateOnly, parsed));
        }}
        onBlur={() => {
          commitDraft();
          onBlur?.();
        }}
      />
    </div>
  );
}

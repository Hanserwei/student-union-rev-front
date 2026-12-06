import { DatePicker } from "antd";
import dayjs from "dayjs";
import "dayjs/locale/zh-cn";
import {
  type ComponentPropsWithRef,
  createContext,
  type ReactElement,
  useContext,
  useState,
} from "react";
import { parseWallClock } from "./wall-clock";

type InputProps = ComponentPropsWithRef<"input">;
const ManualInputContext = createContext<Pick<InputProps, "value" | "onChange">>({});

// 保留 DatePicker 的焦点、键盘事件和 ref。文本由表单解析，避免组件在输完分钟时补齐秒和毫秒。
function WallClockInput(props: InputProps): ReactElement {
  const editing = useContext(ManualInputContext);
  return <input {...props} {...editing} />;
}

const components = { input: WallClockInput };
// 面板只展示到秒，调整时分时仍按 1 毫秒保留原值的精度。
const timeOptions = { format: "HH:mm:ss", millisecondStep: 1 } as const;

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

/** 手输与面板选取共用同一时区。URL 筛选仅在确认有效日期后更新。 */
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
  const [open, setOpen] = useState(false);
  const editing = draft?.source === value;
  const text = editing ? draft.text : value;
  const parsed = parseWallClock(text, timeZone, dateOnly);
  const invalid = text.trim() !== "" && !parsed;
  const format = dateOnly ? "YYYY-MM-DD" : "YYYY-MM-DDTHH:mm:ss.SSS";

  function commitText(): void {
    if (!editing || invalid) return;
    setDraft(undefined);
    const normalized = parsed?.format(format) ?? "";
    if (normalized !== value) onValueChange(normalized);
  }

  return (
    <ManualInputContext
      value={{
        ...(editing || invalid ? { value: text } : {}),
        onChange: (event) => {
          const raw = event.currentTarget.value;
          setOpen(true);
          setDraft({ source: commitOnBlur ? value : raw, text: raw });
          if (!commitOnBlur) onValueChange(raw);
        },
      }}
    >
      <DatePicker
        {...(id !== undefined ? { id } : {})}
        {...(name !== undefined ? { name } : {})}
        className={`w-full ${className ?? ""}`.trim()}
        components={components}
        value={parsed}
        showTime={dateOnly ? false : timeOptions}
        showNow={timeZone === "local"}
        {...(timeZone === "UTC"
          ? {
              presets: [
                { label: dateOnly ? "今天 (UTC)" : "此刻 (UTC)", value: () => dayjs.utc() },
              ],
            }
          : {})}
        needConfirm={false}
        format={format}
        placeholder={placeholder ?? (dateOnly ? "YYYY-MM-DD" : "YYYY-MM-DDTHH:mm:ss")}
        disabled={Boolean(disabled)}
        inputReadOnly={Boolean(readOnly)}
        open={open && !readOnly && !disabled}
        onOpenChange={setOpen}
        allowClear={!disabled && !readOnly}
        preserveInvalidOnBlur
        status={status ?? (invalid || ariaInvalid ? "error" : "")}
        aria-invalid={Boolean(invalid || ariaInvalid)}
        {...(ariaDescribedBy !== undefined ? { "aria-describedby": ariaDescribedBy } : {})}
        onChange={(next) => {
          setDraft(undefined);
          onValueChange(next?.format(format) ?? "");
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && editing) {
            commitText();
            if (!invalid) setOpen(false);
          }
          if (event.key === "Escape" && commitOnBlur) setDraft(undefined);
        }}
        onBlur={() => {
          commitText();
          onBlur?.();
        }}
      />
    </ManualInputContext>
  );
}

import { Select as Base } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import type { ReactElement } from "react";
import { fieldStyle, focusRing, popupStyle } from "../../lib/control-styles";
import type { SelectProps } from "../../lib/overlay-props";
import { cn } from "../../lib/utils";

/** 受控单选器支持空值、禁用项、键盘导航及原生表单序列化。 */
export function Select({
  value,
  onValueChange,
  options,
  placeholder = "请选择",
  name,
  required,
  form,
  disabled,
  className,
  ...triggerProps
}: SelectProps): ReactElement {
  const hasEmptyOption = options.some((option) => option.value === "");
  return (
    <Base.Root<string>
      items={options}
      value={value === "" && !hasEmptyOption ? null : value}
      onValueChange={(next) => onValueChange(next ?? "")}
      name={name}
      form={form}
      disabled={disabled}
      required={required}
    >
      <Base.Trigger
        {...triggerProps}
        data-slot="select-trigger"
        className={cn(
          fieldStyle,
          focusRing,
          "inline-flex min-h-11 min-w-11 items-center justify-between gap-2 px-3 text-start md:min-h-(--control-height) data-popup-open:border-ring",
          !value && "text-muted-foreground",
          className,
        )}
      >
        <Base.Value
          placeholder={hasEmptyOption ? undefined : placeholder}
          className="min-w-0 truncate"
        />
        <ChevronDown aria-hidden size={16} className="shrink-0 text-muted-foreground" />
      </Base.Trigger>
      <Base.Portal>
        <Base.Positioner
          align="start"
          alignItemWithTrigger={false}
          sideOffset={5}
          collisionPadding={8}
          className="z-70"
        >
          <Base.Popup
            data-slot="select-popup"
            className={cn(
              popupStyle,
              "min-w-(--anchor-width) max-w-(--available-width) overflow-hidden",
            )}
          >
            <Base.List className="scrollbar-thin max-h-[min(20rem,var(--available-height))] overflow-y-auto overscroll-contain p-1">
              {options.map((option) => (
                <Base.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  label={option.label}
                  className="flex min-h-11 cursor-default items-center justify-between gap-3 rounded-md px-3 py-1.5 text-sm outline-none data-highlighted:bg-accent data-selected:text-primary-soft-foreground data-disabled:opacity-45 md:min-h-(--control-height)"
                >
                  <Base.ItemText className="wrap-anywhere">{option.label}</Base.ItemText>
                  <Base.ItemIndicator>
                    <Check aria-hidden size={16} />
                  </Base.ItemIndicator>
                </Base.Item>
              ))}
            </Base.List>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}

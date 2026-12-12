import {
  Button,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@student-union/ui";
import { ArrowDownUp, Check, ChevronDown, X } from "lucide-react";
import type { ReactElement } from "react";
import { pillClass } from "./filter-display";

interface ChoiceDrawerProps<T extends string> {
  title: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onSelect: (value: T) => void;
  sort?: boolean;
}

export function ChoiceDrawer<T extends string>({
  title,
  value,
  options,
  onSelect,
  sort,
}: ChoiceDrawerProps<T>): ReactElement {
  const current = options.find((item) => item.value === value);
  const selected = value !== options[0]?.value;
  return (
    <Drawer>
      <DrawerTrigger
        render={
          <Button
            variant="ghost"
            className={
              sort
                ? `-mr-2 rounded-full px-2 text-[13px] ${selected ? "text-primary" : "text-muted-foreground"}`
                : pillClass(selected)
            }
          />
        }
        aria-label={`${title}，${current?.label ?? "全部"}`}
      >
        {sort && <ArrowDownUp aria-hidden size={14} />}
        <span className="truncate">{current?.label ?? title}</span>
        {!sort && <ChevronDown aria-hidden size={14} className="shrink-0" />}
      </DrawerTrigger>
      <DrawerContent className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <DrawerTitle className="text-lg font-semibold">{title}</DrawerTitle>
          <DrawerClose aria-label={`关闭${title}`} render={<Button variant="ghost" size="icon" />}>
            <X size={18} aria-hidden />
          </DrawerClose>
        </div>
        <div className="grid gap-2 rounded-2xl bg-surface-subtle p-1.5">
          {options.map((item) => (
            <DrawerClose
              key={item.value}
              aria-pressed={value === item.value}
              render={
                <Button
                  variant="ghost"
                  className="min-h-12 justify-between gap-2 whitespace-normal px-3.5 text-left wrap-anywhere aria-pressed:bg-primary-soft aria-pressed:font-semibold aria-pressed:text-primary-soft-foreground"
                />
              }
              onClick={() => onSelect(item.value)}
            >
              {item.label}
              {value === item.value && <Check aria-hidden className="shrink-0" size={17} />}
            </DrawerClose>
          ))}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

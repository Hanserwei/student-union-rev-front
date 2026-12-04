import {
  Button,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@student-union/ui";
import { Check, ChevronDown } from "lucide-react";
import type { ReactElement } from "react";

interface ChoiceDrawerProps<T extends string> {
  title: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onSelect: (value: T) => void;
}

export function ChoiceDrawer<T extends string>({
  title,
  value,
  options,
  onSelect,
}: ChoiceDrawerProps<T>): ReactElement {
  const current = options.find((item) => item.value === value);
  return (
    <Drawer>
      <DrawerTrigger
        render={<Button variant="outline" className="min-h-11 min-w-11 rounded-full px-3" />}
        aria-label={`${title}，${current?.label ?? "全部"}`}
      >
        {current?.label ?? title}
        <ChevronDown aria-hidden size={14} />
      </DrawerTrigger>
      <DrawerContent className="mx-auto max-w-2xl">
        <DrawerTitle className="text-lg font-semibold">{title}</DrawerTitle>
        <div className="grid gap-2">
          {options.map((item) => (
            <DrawerClose
              key={item.value}
              render={
                <Button
                  variant={value === item.value ? "outline" : "ghost"}
                  className="min-h-11 justify-between"
                />
              }
              onClick={() => onSelect(item.value)}
            >
              {item.label}
              {value === item.value && <Check aria-label="已选" size={16} />}
            </DrawerClose>
          ))}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

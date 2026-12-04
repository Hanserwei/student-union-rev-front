import type { ReactElement } from "react";
import { Select } from "./select";

interface PickerTimeControlsProps {
  label: string;
  clock: string;
  onChange: (value: string) => void;
}

function timeOptions(count: number): { value: string; label: string }[] {
  return Array.from({ length: count }, (_, index) => {
    const value = String(index).padStart(2, "0");
    return { value, label: value };
  });
}
const hours = timeOptions(24);
const minutes = timeOptions(60);

export function PickerTimeControls({
  label,
  clock,
  onChange,
}: PickerTimeControlsProps): ReactElement {
  return (
    <div className="flex items-center gap-2 border-t border-border/70 pt-2 tabular-nums">
      <span className="me-auto text-xs font-medium text-muted-foreground">{label}</span>
      <Select
        aria-label="小时"
        className="w-auto"
        options={hours}
        value={clock.slice(0, 2)}
        onValueChange={(hour) => onChange(hour + clock.slice(2))}
      />
      <span aria-hidden className="text-muted-foreground">
        :
      </span>
      <Select
        aria-label="分钟"
        className="w-auto"
        options={minutes}
        value={clock.slice(3, 5)}
        onValueChange={(minute) => onChange(clock.slice(0, 3) + minute + clock.slice(5))}
      />
    </div>
  );
}

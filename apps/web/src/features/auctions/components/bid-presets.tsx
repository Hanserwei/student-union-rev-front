import { Button } from "@student-union/ui";
import type { ReactElement } from "react";

interface BidPresetsProps {
  minimum: number;
  step: number;
  amount: number | undefined;
  pending: boolean;
  onSelect: (amount: string) => void;
}

export function BidPresets({
  minimum,
  step,
  amount,
  pending,
  onSelect,
}: BidPresetsProps): ReactElement {
  return (
    <fieldset aria-label="快捷加价" className="grid min-w-0 grid-cols-4 gap-2">
      {[0, 1, 2, 5].map((n) => {
        const value = minimum + n * step;
        const label = n === 0 ? "最低价" : `+${n} 步长`;
        return (
          <Button
            key={n}
            variant="ghost"
            type="button"
            disabled={pending || !Number.isSafeInteger(value)}
            aria-label={label}
            aria-description={`出价 ${value} 分`}
            aria-pressed={amount === value}
            className="min-h-14 flex-col gap-0.5 rounded-xl bg-surface-subtle px-1 py-2 text-xs text-muted-foreground tabular-nums aria-pressed:bg-primary-soft aria-pressed:text-primary-soft-foreground aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-primary md:min-h-14"
            onClick={() => onSelect(String(value))}
          >
            {label}
            <span className="max-w-full text-sm font-semibold whitespace-normal wrap-anywhere">
              {value}
            </span>
          </Button>
        );
      })}
    </fieldset>
  );
}

import { Button } from "@student-union/ui";
import type { ReactElement } from "react";

export function AuctionTabs<T extends string>({
  labels,
  value,
  onChange,
}: {
  labels: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}): ReactElement {
  return (
    <fieldset aria-label="场次筛选" className="flex flex-wrap gap-2">
      {(Object.keys(labels) as T[]).map((tab) => (
        <Button
          key={tab}
          aria-pressed={tab === value}
          onClick={() => onChange(tab)}
          variant={tab === value ? "default" : "outline"}
          className="min-h-11 min-w-11 rounded-full px-3"
        >
          {labels[tab]}
        </Button>
      ))}
    </fieldset>
  );
}

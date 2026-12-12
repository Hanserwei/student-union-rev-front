import { Clock3 } from "lucide-react";
import type { ReactElement } from "react";
import { clockLabel } from "../hooks/use-auction-clock";

export function AuctionCountdown({
  seconds,
  urgent,
  large,
}: {
  seconds: number;
  urgent: boolean;
  large: boolean;
}): ReactElement {
  return (
    <div
      className={`relative isolate ml-auto max-w-full text-right ${urgent ? "text-warning-soft-foreground" : ""}`}
    >
      {urgent && (
        <span
          aria-hidden
          className="absolute -inset-x-2.5 -inset-y-1.5 -z-10 overflow-hidden rounded-lg bg-warning-soft"
        >
          <span className="absolute inset-0 bg-warning/10 motion-safe:animate-pulse" />
        </span>
      )}
      <p
        className={`flex items-center justify-end gap-1.5 text-xs ${urgent ? "font-medium" : "text-muted-foreground"}`}
      >
        {urgent ? (
          <span
            aria-hidden
            className="size-2 rounded-full bg-warning ring-4 ring-warning/15 motion-safe:animate-pulse"
          />
        ) : (
          <Clock3 aria-hidden size={13} />
        )}
        剩余时间
      </p>
      <p
        role="timer"
        aria-label="剩余时间"
        className={`mt-1 font-semibold tracking-tight tabular-nums ${large ? "text-[28px] leading-9" : "text-2xl"}`}
      >
        {clockLabel(seconds)}
      </p>
    </div>
  );
}

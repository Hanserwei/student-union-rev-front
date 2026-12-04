import { remainingAuctionSeconds } from "@student-union/domain";
import { useEffect, useEffectEvent, useRef, useState } from "react";

export function useAuctionClock(
  deadline: string | undefined,
  serverOffsetMs: number,
  onExpire?: () => void,
): number | undefined {
  const [now, setNow] = useState(() => Date.now());
  const expired = useRef<string | undefined>(undefined);
  const notify = useEffectEvent(() => onExpire?.());
  const seconds = deadline ? remainingAuctionSeconds(deadline, now, serverOffsetMs) : undefined;
  const ticking = seconds != null && seconds > 0;
  useEffect(() => {
    if (!ticking) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [ticking]);
  useEffect(() => {
    // 同一个截止时刻只核对一次；延时后的新截止时刻会再次触发核对。
    if (seconds === 0 && deadline && expired.current !== deadline) {
      expired.current = deadline;
      notify();
    }
  }, [seconds, deadline]);
  return seconds;
}

export function clockLabel(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return [hours, minutes, seconds % 60].map((n) => String(n).padStart(2, "0")).join(":");
}

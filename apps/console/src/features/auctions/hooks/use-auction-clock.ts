import { useEffect, useState } from "react";

// 状态只在开拍或实际截止边界上变化，不必逐秒重绘整张表。浏览器恢复焦点时重新校时。
export function useAuctionClock(
  instants: readonly (string | undefined)[],
  serverOffset: number,
): number {
  const [observed, setObserved] = useState(Date.now);
  const next = Math.min(
    ...instants
      .map((value) => Date.parse(value ?? ""))
      .filter((value) => value > observed + serverOffset),
  );
  useEffect(() => {
    const update = () => setObserved(Date.now());
    const timer = Number.isFinite(next)
      ? window.setTimeout(
          update,
          Math.max(0, Math.min(next - Date.now() - serverOffset, 2_147_483_647)),
        )
      : undefined;
    window.addEventListener("focus", update);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", update);
    };
  }, [next, observed, serverOffset]);
  return observed + serverOffset;
}

import { type Instant, instantDate } from "./instant";

/** 通知与活动在 [startsAt, endsAt) 内有效，结束时间为空或缺省时持续有效；倒置或空区间不生效。 */
export function isInTimeWindow(now: Instant, startsAt: Instant, endsAt?: Instant | null): boolean {
  const current = instantDate(now).getTime();
  return (
    current >= instantDate(startsAt).getTime() &&
    (endsAt == null || current < instantDate(endsAt).getTime())
  );
}

/** 以服务端的有效结束时刻计算倒计时；未满一秒向上取整，过期返回零。 */
export function remainingAuctionSeconds(
  effectiveEndsAt: Instant,
  now: Instant = Date.now(),
  serverOffsetMs = 0,
): number {
  if (!Number.isFinite(serverOffsetMs)) throw new RangeError("服务器时钟偏移必须为有限毫秒数");
  // 最后 60 秒的出价可能触发延时；使用服务端更新后的截止时间和校正后的本地时钟。
  const correctedNow = instantDate(now).getTime() + serverOffsetMs;
  return Math.max(0, Math.ceil((instantDate(effectiveEndsAt).getTime() - correctedNow) / 1000));
}

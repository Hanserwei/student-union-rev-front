import type { ConsoleAccount } from "../../lib/session";

/** 旧版完成记录的键名，也是各账号独立完成标记的前缀。 */
export const ONBOARDING_STORAGE_KEY = "su.console.onboarding";

/**
 * 当前引导内容版本号。
 *
 * Why：当控制台业务流程或核心风控规则发生重大更新时递增此版本号，
 * 即可让已看过旧版引导的账号在下次进入首页时重新看到最新引导。
 */
export const ONBOARDING_VERSION = 1;

/** 控制台全部引导场景标识。 */
export const TOUR_IDS = {
  adminIntro: "admin-intro",
  reviewerIntro: "reviewer-intro",
  reviewWorkflow: "review-workflow",
  coldStartSetup: "cold-start-setup",
  memberGovernance: "member-governance",
  opsAndTimeSafety: "ops-and-time-safety",
} as const;

export type TourId = (typeof TOUR_IDS)[keyof typeof TOUR_IDS];

const VALID_TOUR_IDS: ReadonlySet<string> = new Set<string>(Object.values(TOUR_IDS));

/** 持久化至 `localStorage` 的最小数据结构（不含任何账号敏感信息或业务数据）。 */
export interface PersistedOnboardingState {
  version: number;
  completed: Record<string, Partial<Record<TourId, number>>>;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * 为当前登录账号派生稳定的本地隔离键。
 *
 * Why：同一浏览器常在管理员与审核员账号间切换；按 `userId`（缺失时回退 `username`）
 * 隔离完成记录，可避免一个账号跳过引导后吞掉另一账号的首次角色指引。
 */
export function resolveAccountKey(account: Pick<ConsoleAccount, "userId" | "username">): string {
  const userId = account.userId?.trim();
  if (userId) return userId;
  const username = account.username?.trim();
  if (username) return username;
  return "anonymous";
}

/** 校验并清洗持久化状态，对损坏或篡改的 `localStorage` 内容安全回退。 */
export function sanitizePersistedOnboarding(raw: unknown): PersistedOnboardingState {
  if (!isPlainObject(raw)) {
    return { version: ONBOARDING_VERSION, completed: {} };
  }

  const version =
    typeof raw.version === "number" && Number.isInteger(raw.version) && raw.version > 0
      ? raw.version
      : ONBOARDING_VERSION;

  const completed: Record<string, Partial<Record<TourId, number>>> = {};
  if (isPlainObject(raw.completed)) {
    for (const [accountKey, record] of Object.entries(raw.completed)) {
      if (!accountKey.trim() || !isPlainObject(record)) continue;
      const cleanRecord: Partial<Record<TourId, number>> = {};
      for (const [tourKey, completedVersion] of Object.entries(record)) {
        if (
          VALID_TOUR_IDS.has(tourKey) &&
          typeof completedVersion === "number" &&
          Number.isInteger(completedVersion) &&
          completedVersion > 0
        ) {
          cleanRecord[tourKey as TourId] = completedVersion;
        }
      }
      if (Object.keys(cleanRecord).length > 0) {
        completed[accountKey] = cleanRecord;
      }
    }
  }

  return { version, completed };
}

/** 判断指定账号是否已完成目标引导的指定版本。 */
export function isTourCompleted(
  completed: PersistedOnboardingState["completed"],
  accountKey: string,
  tourId: TourId,
  expectedVersion: number = ONBOARDING_VERSION,
): boolean {
  return completed[accountKey]?.[tourId] === expectedVersion;
}

function completionKey(accountKey: string, tourId: TourId): string {
  return `${ONBOARDING_STORAGE_KEY}.${ONBOARDING_VERSION}.${tourId}.${accountKey}`;
}

/** 独立键只写一次完成事实，并发标签页完成其他引导时也不会覆盖此记录。 */
export function saveTourCompletion(accountKey: string, tourId: TourId): void {
  try {
    globalThis.localStorage?.setItem(completionKey(accountKey, tourId), "1");
  } catch {
    // 存储受限时由当前标签页的 Zustand 状态保留完成记录。
  }
}

/** 首次引导判定直接读取共享存储，也兼容旧版本的 Zustand 完成记录。 */
export function hasStoredCompletion(accountKey: string, tourId: TourId): boolean {
  try {
    const storage = globalThis.localStorage;
    if (storage?.getItem(completionKey(accountKey, tourId)) === "1") return true;
    const previous = storage?.getItem(ONBOARDING_STORAGE_KEY);
    if (!previous) return false;
    const envelope: unknown = JSON.parse(previous);
    return (
      isPlainObject(envelope) &&
      isTourCompleted(sanitizePersistedOnboarding(envelope.state).completed, accountKey, tourId)
    );
  } catch {
    return false;
  }
}

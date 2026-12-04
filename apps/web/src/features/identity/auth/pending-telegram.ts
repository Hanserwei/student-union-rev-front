import type { components } from "@student-union/api-client";

type PendingTelegram = Pick<
  components["schemas"]["TelegramLoginResponse"],
  "pendingTelegramToken" | "displayName" | "avatarUrl"
>;

// 一次性交接仅跨登录与注册两页存活，刷新、关闭标签页后必须重新向 Telegram 验证。
let pending: PendingTelegram | undefined;
export function handOffTelegram({
  pendingTelegramToken,
  displayName,
  avatarUrl,
}: PendingTelegram): void {
  pending = {
    pendingTelegramToken: pendingTelegramToken ?? null,
    displayName: displayName ?? null,
    avatarUrl: avatarUrl ?? null,
  };
}

export function readTelegram(): PendingTelegram | undefined {
  return pending;
}

export function clearTelegram(): void {
  pending = undefined;
}

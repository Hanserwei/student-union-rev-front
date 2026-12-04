import type { components } from "@student-union/api-client";

type PendingTelegram = Pick<
  components["schemas"]["TelegramLoginResponse"],
  "pendingTelegramToken" | "displayName" | "avatarUrl"
>;

declare module "@tanstack/react-router" {
  interface HistoryState {
    telegramRegistration?: string;
  }
}

// 历史记录只持有随机流程标识。令牌和昵称仅在对应注册流程的内存中存活。
let pending: (PendingTelegram & { flow: string }) | undefined;
const listeners = new Set<() => void>();

export function handOffTelegram({
  pendingTelegramToken,
  displayName,
  avatarUrl,
}: PendingTelegram): string {
  const flow = crypto.getRandomValues(new Uint32Array(4)).join("-");
  pending = {
    flow,
    pendingTelegramToken: pendingTelegramToken ?? null,
    displayName: displayName ?? null,
    avatarUrl: avatarUrl ?? null,
  };
  for (const notify of listeners) notify();
  return flow;
}

export function readTelegram(flow: string | undefined): PendingTelegram | undefined {
  return pending?.flow === flow ? pending : undefined;
}

export function subscribeTelegram(notify: () => void): () => void {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export function clearTelegram(): void {
  if (!pending) return;
  pending = undefined;
  for (const notify of listeners) notify();
}

import { fireEvent, screen } from "@testing-library/react";
import { vi } from "vitest";
import type { TelegramLogin } from "../../src/features/identity/auth/telegram-sdk";

export const telegramUser = {
  id: 91,
  first_name: "河 流",
  last_name: "张",
  username: "river_test",
  photo_url: "https://example.org/river.jpg",
  auth_date: 1780000000,
  hash: "signed-proof",
};

export function telegramScript(): HTMLScriptElement {
  const script = document.querySelector<HTMLScriptElement>(
    'script[src="https://telegram.org/js/telegram-widget.js?22"]',
  );
  if (!script) throw new Error("未找到 Telegram SDK");
  return script;
}

export async function readyTelegram(auth: TelegramLogin["auth"]): Promise<void> {
  await screen.findByRole("button", { name: "正在加载 Telegram…" });
  vi.stubGlobal("Telegram", { Login: { auth } });
  fireEvent.load(telegramScript());
}

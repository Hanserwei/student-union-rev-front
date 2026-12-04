import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TelegramWidget } from "../src/features/identity/auth/telegram-widget";
import { readyTelegram, telegramScript, telegramUser } from "./fixtures/telegram";

beforeEach(() => vi.stubEnv("VITE_TELEGRAM_BOT_ID", "123456"));
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("没有授权手势时仅预加载无个人资料的 SDK，点击后才使用公开 ID 请求授权", async () => {
  const auth = vi.fn();
  render(<TelegramWidget onSigned={vi.fn()} />);
  expect(telegramScript().hasAttribute("data-telegram-login")).toBe(false);

  await readyTelegram(auth);

  expect(auth).not.toHaveBeenCalled();
  expect(document.querySelector("iframe")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "使用 Telegram 登录" }));
  expect(auth).toHaveBeenCalledWith({ bot_id: 123456, request_access: true }, expect.any(Function));
});

it("脚本加载失败时可以重新加载并使用绑定按钮", async () => {
  render(<TelegramWidget binding onSigned={vi.fn()} />);
  fireEvent.error(telegramScript());
  expect(screen.getByText("Telegram 脚本未能加载，请检查网络后重试。")).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "重新加载 Telegram" }));
  await readyTelegram(vi.fn());

  expect(screen.getByRole("button", { name: "绑定 Telegram 账号" })).toBeDefined();
});

it("弹窗没有回调时可重新授权，旧窗口回调随后到达时不提交签名", async () => {
  let previous: ((payload: unknown) => void) | undefined;
  const onSigned = vi.fn(async () => {});
  render(<TelegramWidget onSigned={onSigned} />);
  await readyTelegram((_, done) => {
    previous = done;
  });
  fireEvent.click(screen.getByRole("button", { name: "使用 Telegram 登录" }));
  expect(screen.getByText(/若未看到授权窗口/)).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "重新授权" }));
  await readyTelegram((_, done) => done(false));
  previous?.(telegramUser);
  fireEvent.click(screen.getByRole("button", { name: "使用 Telegram 登录" }));

  expect(onSigned).not.toHaveBeenCalled();
  expect(screen.getByText("Telegram 授权未完成，可以重试。")).toBeDefined();
});

it("离开页面后到达的授权结果失效", async () => {
  let complete: ((payload: unknown) => void) | undefined;
  const onSigned = vi.fn(async () => {});
  const page = render(<TelegramWidget binding onSigned={onSigned} />);
  await readyTelegram((_, done) => {
    complete = done;
  });
  fireEvent.click(screen.getByRole("button", { name: "绑定 Telegram 账号" }));

  page.unmount();
  act(() => complete?.(telegramUser));

  expect(onSigned).not.toHaveBeenCalled();
});

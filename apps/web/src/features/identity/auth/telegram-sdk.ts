import type { paths } from "@student-union/api-client";

export type SignedTelegramFields =
  paths["/api/v1/public/auth/telegram/login"]["post"]["requestBody"]["content"]["application/json"];

type TelegramLogin = {
  auth: (
    options: { bot_id: number; request_access: true },
    done: (payload: unknown) => void,
  ) => void;
};

declare global {
  interface Window {
    Telegram?: { Login?: TelegramLogin };
  }
}

export function telegramBotId(): number | undefined {
  const value = import.meta.env.VITE_TELEGRAM_BOT_ID?.trim();
  if (!value || !/^[1-9]\d*$/.test(value)) return undefined;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : undefined;
}

/** 每次重新加载取独立 SDK 回调。省略 Widget 属性，防止脚本在页面嵌入带第三方身份的 iframe。 */
export function loadTelegramLogin(loaded: (login?: TelegramLogin) => void): () => void {
  const script = document.createElement("script");
  script.src = "https://telegram.org/js/telegram-widget.js?22";
  script.async = true;
  const timeout = window.setTimeout(() => finish(), 12_000);
  function stopListening(): void {
    window.clearTimeout(timeout);
    script.onload = null;
    script.onerror = null;
  }
  function dispose(): void {
    stopListening();
    script.remove();
  }
  function finish(login?: TelegramLogin): void {
    stopListening();
    if (!login) script.remove();
    loaded(login);
  }
  script.onload = () => finish(window.Telegram?.Login);
  script.onerror = () => finish();
  document.head.append(script);
  return dispose;
}

/** 验签覆盖字段原文。仅将 SDK 的数字按契约转成十进制字符串，保留所有字段名与文本。 */
export function signedTelegramFields(payload: unknown): SignedTelegramFields | undefined {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return undefined;
  const fields: SignedTelegramFields = {};
  for (const [key, value] of Object.entries(payload)) {
    if (typeof value !== "string" && !(typeof value === "number" && Number.isSafeInteger(value)))
      return undefined;
    fields[key] = String(value);
  }
  return fields.id && fields.first_name && fields.auth_date && fields.hash ? fields : undefined;
}

export type { TelegramLogin };

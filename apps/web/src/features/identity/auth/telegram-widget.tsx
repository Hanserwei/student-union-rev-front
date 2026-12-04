import type { paths } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import { type ReactElement, useEffect, useEffectEvent, useId, useRef, useState } from "react";

type SignedFields =
  paths["/api/v1/public/auth/telegram/login"]["post"]["requestBody"]["content"]["application/json"];
interface TelegramWidgetProps {
  onSigned: (fields: SignedFields) => Promise<void>;
  binding?: boolean;
}
export function TelegramWidget({ onSigned, binding }: TelegramWidgetProps): ReactElement | null {
  const bot = import.meta.env.VITE_TELEGRAM_BOT_USERNAME?.trim();
  const id = useId();
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const processing = useRef(false);
  const handleSigned = useEffectEvent(async (payload: unknown) => {
    if (processing.current || typeof payload !== "object" || !payload || Array.isArray(payload))
      return;
    const fields: SignedFields = {};
    for (const [key, value] of Object.entries(payload)) {
      // Widget 的 id、auth_date 可能是数字；服务端按字符串校验原始签名字段。
      if (typeof value !== "number" && typeof value !== "string") return;
      fields[key] = String(value);
    }
    processing.current = true;
    setBusy(true);
    try {
      await onSigned(fields);
    } finally {
      processing.current = false;
      setBusy(false);
    }
  });
  useEffect(() => {
    const container = host.current;
    if (!bot || !container) return;
    const callback = `suTelegram${id.replace(/\W/g, "")}_${attempt}`;
    const script = document.createElement("script");
    script.src = "https://telegram.org/js/telegram-widget.js?22";
    script.async = true;
    script.dataset.telegramLogin = bot;
    script.dataset.size = "large";
    script.dataset.onauth = `${callback}(user)`;
    script.onerror = () => setFailed(true);
    Reflect.defineProperty(window, callback, { configurable: true, value: handleSigned });
    container.append(script);
    return () => {
      Reflect.deleteProperty(window, callback);
      container.replaceChildren();
    };
  }, [bot, id, attempt]);
  if (!bot)
    return binding ? (
      <p className="text-sm text-muted-foreground">当前环境未启用 Telegram 绑定。</p>
    ) : null;
  return (
    <section className="grid gap-2" aria-label={binding ? "绑定 Telegram" : "Telegram 登录"}>
      <div ref={host} aria-busy={busy} className="min-w-0 overflow-hidden" />
      {busy && (
        <p role="status" className="text-sm text-muted-foreground">
          正在验证 Telegram 身份…
        </p>
      )}
      {failed && (
        <Button
          variant="outline"
          type="button"
          onClick={() => {
            setFailed(false);
            setAttempt(attempt + 1);
          }}
        >
          重新加载 Telegram 登录
        </Button>
      )}
    </section>
  );
}

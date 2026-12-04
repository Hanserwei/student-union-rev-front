import { Button } from "@student-union/ui";
import { LoaderCircle, Send } from "lucide-react";
import { type ReactElement, useEffect, useRef, useState } from "react";
import {
  loadTelegramLogin,
  type SignedTelegramFields,
  signedTelegramFields,
  type TelegramLogin,
  telegramBotId,
} from "./telegram-sdk";

interface TelegramWidgetProps {
  onSigned: (fields: SignedTelegramFields, isCurrent: () => boolean) => Promise<void>;
  binding?: boolean;
  disabled?: boolean;
}

type Phase = "loading" | "ready" | "unavailable" | "waiting" | "submitting";

export function TelegramWidget({
  onSigned,
  binding,
  disabled,
}: TelegramWidgetProps): ReactElement | null {
  const botId = telegramBotId();
  const login = useRef<TelegramLogin | undefined>(undefined);
  const attempt = useRef(0);
  const [reload, setReload] = useState(0);
  const [phase, setPhase] = useState<Phase>("loading");
  const [notice, setNotice] = useState("");

  const loadId = botId && !disabled ? reload + 1 : 0;
  useEffect(() => {
    if (!loadId) return;
    setNotice("");
    setPhase("loading");
    const dispose = loadTelegramLogin((sdk) => {
      login.current = sdk;
      setPhase(typeof sdk?.auth === "function" ? "ready" : "unavailable");
    });
    return () => {
      // 离开页面、切换账号或启动密码登录后，旧授权窗口仍可能回传身份。
      attempt.current++;
      login.current = undefined;
      dispose();
    };
  }, [loadId]);

  function retry(): void {
    attempt.current++;
    setPhase("loading");
    setNotice("");
    setReload(reload + 1);
  }

  function authorize(): void {
    const sdk = login.current;
    if (!botId || !sdk || phase !== "ready") return;
    const current = ++attempt.current;
    setNotice("");
    setPhase("waiting");
    try {
      // 浏览器仅允许在当前点击调用栈内打开授权窗口，不能先 await 脚本或接口。
      sdk.auth({ bot_id: botId, request_access: true }, (payload) => {
        if (attempt.current !== current) return;
        const submitting = ++attempt.current;
        const fields = signedTelegramFields(payload);
        if (!fields) {
          setPhase("ready");
          setNotice("Telegram 授权未完成，可以重试。");
          return;
        }
        setPhase("submitting");
        void onSigned(fields, () => attempt.current === submitting)
          .catch(() => {
            if (attempt.current === submitting) setNotice("Telegram 身份验证失败，请重试。");
          })
          .finally(() => {
            if (attempt.current === submitting) setPhase("ready");
          });
      });
    } catch {
      attempt.current++;
      setPhase("ready");
      setNotice("无法打开 Telegram 授权窗口。请允许弹窗，或用系统浏览器打开后重试。");
    }
  }

  if (!botId)
    return binding ? (
      <p className="text-sm text-muted-foreground">当前环境未启用 Telegram 绑定。</p>
    ) : null;
  const label = binding ? "绑定 Telegram 账号" : "使用 Telegram 登录";
  const labels = {
    ready: label,
    loading: "正在加载 Telegram…",
    unavailable: "重新加载 Telegram",
    waiting: "等待 Telegram 授权…",
    submitting: "正在验证 Telegram 身份…",
  };
  const busy = phase === "loading" || phase === "waiting" || phase === "submitting";
  return (
    <section className="grid gap-2" aria-label={binding ? "绑定 Telegram" : "Telegram 登录"}>
      <Button
        variant="outline"
        type="button"
        className="w-full text-primary"
        disabled={disabled || busy}
        aria-busy={busy}
        onClick={phase === "unavailable" ? retry : authorize}
      >
        {busy ? (
          <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />
        ) : (
          <Send aria-hidden className="size-4" />
        )}
        {labels[phase]}
      </Button>
      {phase === "waiting" && (
        <>
          <p role="status" className="text-sm text-muted-foreground">
            若未看到授权窗口，请允许弹窗，或用系统浏览器打开后重试。
          </p>
          <Button variant="ghost" type="button" onClick={retry}>
            重新授权
          </Button>
        </>
      )}
      {phase === "unavailable" && (
        <p role="status" className="text-sm text-muted-foreground">
          Telegram 脚本未能加载，请检查网络后重试。
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      )}
    </section>
  );
}

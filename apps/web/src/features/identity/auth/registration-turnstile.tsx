import {
  DEFAULT_ONLOAD_NAME,
  DEFAULT_SCRIPT_ID,
  SCRIPT_URL,
  Turnstile,
} from "@marsidev/react-turnstile";
import { Button } from "@student-union/ui";
import { type ComponentProps, type ReactElement, useEffect, useState } from "react";

type RegistrationTurnstileProps = ComponentProps<typeof Turnstile> & { chinaEndpoint: boolean };

export function RegistrationTurnstile({
  chinaEndpoint,
  ...props
}: RegistrationTurnstileProps): ReactElement {
  const [failure, setFailure] = useState<"network" | "region">();
  const base = chinaEndpoint
    ? "https://challenges.cloudflare-cn.com/turnstile/v0/api.js"
    : SCRIPT_URL;
  const src = `${base}?onload=${DEFAULT_ONLOAD_NAME}&render=explicit`;

  useEffect(() => {
    if (failure) return;
    // SDK 在同一文档只初始化一次。脚本地址只能由这两个固定源选取，且须与后端 Siteverify 同区。
    const existing = document.querySelector<HTMLScriptElement>(`script#${DEFAULT_SCRIPT_ID}`);
    if (existing && existing.src !== src) {
      setFailure("region");
      return;
    }
    const script = existing ?? document.createElement("script");
    function failed(): void {
      setFailure("network");
    }
    script.addEventListener("error", failed);
    if (!existing) {
      script.id = DEFAULT_SCRIPT_ID;
      script.src = src;
      script.async = true;
      script.addEventListener("error", () => script.remove(), { once: true });
      document.head.append(script);
    }
    return () => script.removeEventListener("error", failed);
  }, [src, failure]);

  if (failure) {
    return (
      <div className="grid gap-2" role="alert">
        <p className="text-sm text-destructive">
          {failure === "region"
            ? "验证服务区域已更新，请刷新页面。"
            : "人机验证未能加载，请检查网络后重试。"}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (failure === "region") window.location.reload();
            else setFailure(undefined);
          }}
        >
          {failure === "region" ? "刷新页面" : "重新加载人机验证"}
        </Button>
      </div>
    );
  }
  return <Turnstile {...props} injectScript={false} />;
}

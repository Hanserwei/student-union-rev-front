import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useCityCode } from "../../../lib/city";
import { changeSession } from "../api/session";
import { type AuthWrite, sessionWrite } from "../api/session-write";
import { safeRedirect } from "../schemas/auth-search";

export function useAuthSession(redirect?: string): {
  write: <T>(send: AuthWrite<T>) => Promise<T>;
  finish: (navigate?: boolean) => Promise<void>;
} {
  const city = useCityCode();
  const queryClient = useQueryClient();
  const router = useRouter();
  return {
    write: (send) => sessionWrite(queryClient, city, send),
    async finish(navigate = true) {
      const from = router.state.location;
      try {
        await changeSession(queryClient, "authenticated");
      } catch {
        // 认证已经生效；在“我的”恢复账号读请求，避免重新提交注册或 Telegram 签名。
        if (navigate && router.state.location === from)
          await router.navigate({ to: "/me", replace: true });
        return;
      }
      if (navigate && router.state.location === from)
        await router.navigate({ href: safeRedirect(redirect), replace: true });
    },
  };
}

import { useRouterState } from "@tanstack/react-router";
import { theme as antdTheme, Tour, type TourProps, Typography } from "antd";
import { type ReactElement, useEffect, useRef, useState } from "react";
import type { ConsoleAccount } from "../../../lib/session";
import { resolveAccountKey } from "../progress";
import { useOnboarding } from "../store";
import { resolveTourTarget } from "../target";
import { CONSOLE_TOURS, getIntroTourId } from "../tours";
import { TourActions, tourSectionClass } from "./tour-actions";

function targetsEqual(
  prev: readonly (HTMLElement | null)[],
  next: readonly (HTMLElement | null)[],
): boolean {
  if (prev.length !== next.length) return false;
  return prev.every((item, index) => item === next[index]);
}

/**
 * 运营控制台全局新手引导宿主（基于 Ant Design v6 `<Tour>`）。
 *
 * 负责：
 * 1. 按登录账号维度在默认首页自动触发未完成版本的角色入门引导；
 * 2. 衔接从顶部引导菜单发起的跨路由专题引导，并在离开适配路由时安全收起浮层；
 * 3. 动态解析 `[data-tour]` 锚点可见性，不可见或不存在时回退为居中步骤卡片，避免箭头错指 `(0, 0)`。
 */
export function ConsoleTour({ session }: { session: ConsoleAccount }): ReactElement | null {
  const { token } = antdTheme.useToken();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const accountKey = resolveAccountKey(session);
  const introTourId = getIntroTourId(session);

  const open = useOnboarding((state) => state.open);
  const activeTour = useOnboarding((state) => state.activeTour);
  const currentStep = useOnboarding((state) => state.currentStep);
  const pendingTour = useOnboarding((state) => state.pendingTour);
  const hasCompleted = useOnboarding((state) => state.hasCompleted);
  const startTour = useOnboarding((state) => state.startTour);
  const consumePendingTour = useOnboarding((state) => state.consumePendingTour);
  const setCurrentStep = useOnboarding((state) => state.setCurrentStep);
  const closeTour = useOnboarding((state) => state.closeTour);
  const resetRuntime = useOnboarding((state) => state.resetRuntime);

  const [resolvedTargets, setResolvedTargets] = useState<readonly (HTMLElement | null)[]>([]);
  const previousAccountRef = useRef(accountKey);

  // 切换账号时立即清空上一账号的引导运行时状态，避免跨账号残留浮层。
  useEffect(() => {
    if (previousAccountRef.current !== accountKey) {
      previousAccountRef.current = accountKey;
      resetRuntime();
    }
  }, [accountKey, resetRuntime]);

  // 路由变化时优先衔接跨路由排队的专题引导；若当前打开的引导已不再匹配新路由则安全收起。
  useEffect(() => {
    if (consumePendingTour(pathname)) return;
    if (open && activeTour && !CONSOLE_TOURS[activeTour].matchPath(pathname)) {
      resetRuntime();
    }
  }, [pathname, open, activeTour, consumePendingTour, resetRuntime]);

  // 首次进入角色默认首页且本地未完成当前版本引导时，自动启动入门引导。
  useEffect(() => {
    if (!introTourId || open || pendingTour) return;
    const intro = CONSOLE_TOURS[introTourId];
    if (!intro.matchPath(pathname)) return;
    if (hasCompleted(accountKey, introTourId)) return;
    startTour(introTourId);
  }, [introTourId, open, pendingTour, pathname, hasCompleted, accountKey, startTour]);

  const definition = activeTour ? CONSOLE_TOURS[activeTour] : null;

  // 仅在引导打开期间监听 DOM 挂载与窗口尺寸变化，实时对齐异步渲染或响应式切换后的目标锚点。
  useEffect(() => {
    if (!open || !definition) {
      setResolvedTargets([]);
      return;
    }

    let rafId: number | null = null;
    const syncTargets = (): void => {
      const next = definition.steps.map((step) => resolveTourTarget(step.targets));
      setResolvedTargets((prev) => (targetsEqual(prev, next) ? prev : next));
    };
    const scheduleSync = (): void => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        syncTargets();
      });
    };

    syncTargets();
    window.addEventListener("resize", scheduleSync);
    const observer = new MutationObserver(scheduleSync);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-tour", "hidden", "class", "style"],
    });

    return () => {
      window.removeEventListener("resize", scheduleSync);
      observer.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [open, definition, currentStep, pathname]);

  if (!definition) return null;

  const totalSteps = definition.steps.length;
  const isNarrow = typeof window !== "undefined" && window.innerWidth < 768;
  const steps: NonNullable<TourProps["steps"]> = definition.steps.map((step, index) => {
    const target = resolvedTargets[index] ?? null;
    const isLast = index === totalSteps - 1;
    const placement = isNarrow ? "bottom" : step.placement;
    return {
      title: step.title,
      description: (
        <Typography.Paragraph className="mb-0! text-sm leading-relaxed">
          {step.description}
        </Typography.Paragraph>
      ),
      target,
      ...(placement ? { placement } : {}),
      prevButtonProps: { children: "上一步" },
      nextButtonProps: { children: isLast ? "完成引导" : "下一步" },
    };
  });

  return (
    <Tour
      open={open}
      current={currentStep}
      steps={steps}
      keyboard
      disabledInteraction
      classNames={{ section: tourSectionClass }}
      gap={{ offset: isNarrow ? 4 : 6, radius: 6 }}
      closable={{ "aria-label": "关闭新手引导" }}
      onChange={setCurrentStep}
      onClose={() => closeTour(accountKey)}
      onFinish={() => closeTour(accountKey)}
      indicatorsRender={(current, total) => (
        <Typography.Text type="secondary" className="text-xs tabular-nums">
          {current + 1} / {total}
        </Typography.Text>
      )}
      actionsRender={(originNode, { current, total }) => (
        <TourActions showSkip={current < total - 1} onSkip={() => closeTour(accountKey)}>
          {originNode}
        </TourActions>
      )}
      styles={{
        section: {
          maxWidth: "min(380px, calc(100vw - 24px))",
          border: `1px solid ${token.colorBorderSecondary}`,
        },
        description: {
          color: token.colorTextSecondary,
        },
      }}
    />
  );
}

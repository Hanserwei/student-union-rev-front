import { Button } from "antd";
import { type ReactElement, type ReactNode, useLayoutEffect, useRef } from "react";

export const tourSectionClass = "console-tour-section";

interface TourActionsProps {
  children: ReactNode;
  showSkip: boolean;
  onSkip: () => void;
}

export function TourActions({ children, showSkip, onSkip }: TourActionsProps): ReactElement {
  const actionsRef = useRef<HTMLDivElement>(null);

  // Tour 的按钮随 Portal 挂载。在面板就绪时接管焦点，避免 Tab 或脚本聚焦到遮罩后的工作台。
  useLayoutEffect(() => {
    const section = actionsRef.current?.closest<HTMLElement>(`.${tourSectionClass}`);
    if (!section) return;
    const opener = document.activeElement;
    section.setAttribute("role", "dialog");
    section.setAttribute("aria-modal", "true");
    section.setAttribute("aria-label", "新手引导");

    const buttons = () => Array.from(section.querySelectorAll<HTMLButtonElement>("button:enabled"));
    const focusNext = () => buttons().at(-1)?.focus({ preventScroll: true });
    function containTab(event: KeyboardEvent): void {
      if (event.key !== "Tab") return;
      const controls = buttons();
      const first = controls[0];
      const last = controls.at(-1);
      const active = document.activeElement;
      const boundary = event.shiftKey ? first : last;
      if (active === boundary || !section?.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus({ preventScroll: true });
      }
    }
    function containFocus(event: FocusEvent): void {
      if (event.target instanceof Node && !section?.contains(event.target)) focusNext();
    }

    // 子组件的布局 effect 可能先于 Portal 容器接入 document，下一帧才可聚焦按钮。
    const frame = window.requestAnimationFrame(() => {
      if (!section.contains(document.activeElement)) focusNext();
    });
    document.addEventListener("keydown", containTab, true);
    document.addEventListener("focusin", containFocus);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", containTab, true);
      document.removeEventListener("focusin", containFocus);
      const trigger =
        opener instanceof HTMLElement && opener !== document.body && opener.isConnected
          ? opener
          : document.querySelector<HTMLElement>('[data-tour="header-guide-trigger"]');
      trigger?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div ref={actionsRef} className="flex items-center gap-2">
      {showSkip && (
        <Button size="small" type="text" onClick={onSkip}>
          跳过
        </Button>
      )}
      {children}
    </div>
  );
}

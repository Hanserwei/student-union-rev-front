/**
 * 引导目标 DOM 节点解析工具。
 *
 * Why：Ant Design `<Tour>` 若接收到已隐藏（如窄屏下卸载或 `display: none`）
 * 或宽高为 0 的元素，高亮蒙层与箭头可能错指左上角 `(0, 0)`。通过统一校验连接态、
 * 计算样式与几何尺寸并在不可见时返回 `null`，让 `<Tour>` 自动退化为居中卡片。
 */

/** 判断元素当前是否连接在文档中且具有可见的布局区域。 */
export function isTourTargetVisible(element: HTMLElement): boolean {
  if (!element.isConnected) return false;
  if (element.closest("[hidden]")) return false;

  const style = window.getComputedStyle(element);
  if (
    style.display === "none" ||
    style.visibility === "hidden" ||
    style.visibility === "collapse" ||
    Number.parseFloat(style.opacity) === 0
  ) {
    return false;
  }

  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

/**
 * 按优先级列表查找第一个当前可见的 `[data-tour="<id>"]` 锚点元素。
 *
 * 未提供候选锚点、或所有候选锚点均不存在/不可见时返回 `null`。
 */
export function resolveTourTarget(targets?: readonly string[] | null): HTMLElement | null {
  if (typeof document === "undefined" || !targets?.length) return null;

  for (const id of targets) {
    const candidates = document.querySelectorAll<HTMLElement>(`[data-tour="${id}"]`);
    for (const candidate of candidates) {
      if (isTourTargetVisible(candidate)) return candidate;
    }
  }

  return null;
}

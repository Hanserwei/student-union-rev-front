import { expect, it } from "vitest";
import "../styles/globals.css";

const surfaces = [
  "background",
  "surface-subtle",
  "card",
  "surface-elevated",
  "popover",
  "muted",
  "secondary",
  "accent",
  "primary-soft",
];
const tones = ["primary", "destructive", "success", "warning"];

// 让浏览器解析 OKLCH 和变量别名，再用实际绘制的 sRGB 像素计算 WCAG 相对亮度。
function luminance(context: CanvasRenderingContext2D, ...layers: string[]): number {
  for (const color of layers) {
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
  }
  const pixel = context.getImageData(0, 0, 1, 1).data;
  function linear(index: number): number {
    const value = (pixel[index] ?? 0) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }
  return 0.2126 * linear(0) + 0.7152 * linear(1) + 0.0722 * linear(2);
}

it.each(["light", "dark"])("%s 主题的正文与状态色对均达到 4.5:1", (theme) => {
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("无法读取浏览器绘制的颜色");
  const sample = document.createElement("div");
  sample.dataset.theme = theme;
  document.body.append(sample);
  try {
    const style = getComputedStyle(sample);
    function read(token: string): string {
      const color = style.getPropertyValue(`--${token}`).trim();
      expect(CSS.supports("color", color), token).toBe(true);
      return color;
    }
    const check = (background: string, foreground: string, underlay = "background"): void => {
      const a = luminance(context, read(underlay), read(background));
      const b = luminance(context, read(foreground));
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      expect(ratio, `${foreground} / ${background}`).toBeGreaterThanOrEqual(4.5);
    };

    for (const surface of surfaces) {
      for (const text of ["foreground", "muted-foreground", ...tones]) check(surface, text);
    }
    for (const base of ["card", "popover", "secondary", "accent", "media-scrim", ...tones]) {
      check(base, `${base}-foreground`);
    }
    for (const tone of tones) check(`${tone}-soft`, `${tone}-soft-foreground`);
    // 模拟亮色玻璃压在深色封面上，以及暗色玻璃压在亮色封面上。
    check(
      "glass",
      "muted-foreground",
      theme === "light" ? "media-scrim" : "media-scrim-foreground",
    );
  } finally {
    sample.remove();
  }
});

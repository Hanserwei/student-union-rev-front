import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tailwindcss()],
  // 浮层首次打开时也需复用当前页面的 React 实例，避免 Vitest 运行中重新预构建日历并重载页面。
  optimizeDeps: {
    include: [
      "date-fns",
      "date-fns/locale/zh-CN",
      "react-day-picker",
      "react-day-picker/locale/zh-CN",
    ],
  },
  test: {
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
    },
  },
});

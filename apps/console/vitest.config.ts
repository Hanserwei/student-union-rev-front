import { playwright } from "@vitest/browser-playwright";
import { msw } from "msw/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "console-components",
          include: ["test/**/*.test.{ts,tsx}"],
          exclude: ["test/**/*.browser.test.tsx"],
          setupFiles: ["./test/setup.ts"],
          environment: "jsdom",
          environmentOptions: { jsdom: { url: "http://localhost:5174/" } },
        },
      },
      {
        plugins: [msw({ mode: "worker-only" })],
        optimizeDeps: {
          // 首次加载渲染器和日期插件时完成预构建，避免运行中的浏览器测试被 Vite 重载。
          include: ["react-dom/client", "dayjs", "dayjs/plugin/utc", "dayjs/locale/zh-cn"],
        },
        test: {
          name: "console-browser",
          include: ["test/**/*.browser.test.tsx"],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});

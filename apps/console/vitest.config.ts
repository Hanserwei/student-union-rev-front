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
          // 预打包 dayjs 及其 UTC/中文插件，避免浏览器测试中途触发 Vite 二次依赖预优化导致重载。
          include: ["dayjs", "dayjs/plugin/utc", "dayjs/locale/zh-cn"],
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

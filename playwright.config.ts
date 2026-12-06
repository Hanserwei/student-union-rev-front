import { defineConfig, devices } from "@playwright/test";

const webURL = "http://localhost:5175";

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: Boolean(process.env.CI),
  use: { browserName: "chromium", trace: "retain-on-failure" },
  webServer: [
    {
      // 单独的测试进程使用公开样例 ID，避免读取开发者自己的机器人配置。
      command: "pnpm --filter @student-union/web dev --mode e2e --port 5175 --bypass-lock",
      env: { VITE_TELEGRAM_BOT_ID: "123456" },
      url: webURL,
    },
    {
      command: "pnpm --filter @student-union/console dev",
      url: "http://localhost:5174",
      reuseExistingServer: !process.env.CI,
    },
  ],
  projects: [
    {
      name: "identity-android",
      testMatch: ["web-identity.spec.ts", "web-profile.spec.ts"],
      use: { ...devices["Pixel 7"], browserName: "chromium", baseURL: webURL },
    },
    {
      name: "identity-ios",
      testMatch: ["web-identity.spec.ts", "web-profile.spec.ts"],
      use: {
        ...devices["iPhone 13"],
        browserName: "webkit",
        baseURL: webURL,
        colorScheme: "dark",
      },
    },
    { name: "web", testMatch: "web.spec.ts", use: { baseURL: webURL } },
    {
      name: "web-mobile",
      testMatch: ["web.spec.ts", "web-member.spec.ts", "web-incentives.spec.ts"],
      use: {
        baseURL: webURL,
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      },
    },
    {
      name: "console",
      testMatch: [
        "console.spec.ts",
        "console-operations.spec.ts",
        "console-layout.spec.ts",
        "console-onboarding.spec.ts",
      ],
      use: { baseURL: "http://localhost:5174" },
    },
  ],
});

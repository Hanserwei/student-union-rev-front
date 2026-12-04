import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: Boolean(process.env.CI),
  use: { browserName: "chromium", trace: "retain-on-failure" },
  webServer: [
    {
      command: "pnpm --filter @student-union/web dev",
      url: "http://localhost:5173",
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "pnpm --filter @student-union/console dev",
      url: "http://localhost:5174",
      reuseExistingServer: !process.env.CI,
    },
  ],
  projects: [
    { name: "web", testMatch: "web.spec.ts", use: { baseURL: "http://localhost:5173" } },
    {
      name: "web-mobile",
      testMatch: ["web.spec.ts", "web-member.spec.ts", "web-incentives.spec.ts"],
      use: {
        baseURL: "http://localhost:5173",
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      },
    },
    {
      name: "console",
      testMatch: ["console.spec.ts", "console-operations.spec.ts"],
      use: { baseURL: "http://localhost:5174" },
    },
  ],
});

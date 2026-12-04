import { cleanup, render, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupWorker } from "msw/browser";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { ActivityEditor } from "../src/features/incentives/components/activity-editor";
import { activity } from "./incentive-activity-fixture";

const server = setupWorker();
beforeAll(() => server.start({ quiet: true, onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => server.stop());

it("修改活动 CommonMark 后将预览中的正文和 UTC 窗口连同原版本保存", async () => {
  const write = vi.fn();
  // biome-ignore lint/suspicious/noDocumentCookie: 在浏览器中建立已通过 CSRF 预热的测试会话。
  document.cookie = "XSRF-TOKEN=activity-test; path=/";
  server.use(
    http.put("*/api/v1/admin/incentives/activities/:id", async ({ request }) => {
      write(request.headers.has("X-City-Code"), await request.json());
      return HttpResponse.json({ id: activity.id, version: 5 });
    }),
  );
  render(<ActivityEditor existing={{ id: activity.id, row: activity }} onSaved={async () => {}} />);

  await page.getByRole("textbox", { name: "活动正文" }).fill("## 新的参与方式");
  const preview = within(screen.getByRole("region", { name: "实时预览" }));
  expect(await preview.findByRole("heading", { name: "新的参与方式" })).toBeDefined();
  await page.getByRole("button", { name: "保存活动" }).click();

  await expect
    .poll(() => write.mock.calls)
    .toEqual([
      [
        false,
        expect.objectContaining({
          expectedVersion: 4,
          body: "## 新的参与方式",
          startsAt: "2026-06-01T04:00:00.000Z",
          endsAt: "2026-06-03T02:00:00.000Z",
        }),
      ],
    ]);
});

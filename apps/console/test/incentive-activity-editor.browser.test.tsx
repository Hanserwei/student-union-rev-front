import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupWorker } from "msw/browser";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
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

it("活动封面上传完成后才可保存，并提交回执中的同源路径", async () => {
  const path =
    "/api/v1/public/media/activity-cover/2026/12/12345678-90ab-4cde-8f12-34567890abcd.png";
  const upload = vi.fn();
  const write = vi.fn();
  let release: (() => void) | undefined;
  const response = new Promise<void>((resolve) => {
    release = resolve;
  });
  // biome-ignore lint/suspicious/noDocumentCookie: 在浏览器中建立已通过 CSRF 预热的测试会话。
  document.cookie = "XSRF-TOKEN=activity-test; path=/";
  server.use(
    http.post("*/api/v1/admin/media/public", async ({ request }) => {
      const data = await request.formData();
      upload(data.get("usage"), data.get("mediaType"));
      await response;
      return HttpResponse.json({ url: path, mediaType: "IMAGE", sizeBytes: 1 }, { status: 201 });
    }),
    http.put("*/api/v1/admin/incentives/activities/:id", async ({ request }) => {
      write(await request.json());
      return HttpResponse.json({ id: activity.id, version: 5 });
    }),
  );
  render(<ActivityEditor existing={{ id: activity.id, row: activity }} onSaved={async () => {}} />);
  const file = new File([new Uint8Array([1])], "cover.png", { type: "image/png" });

  try {
    fireEvent.click(screen.getByLabelText("封面链接（可选）"));
    fireEvent.change(await screen.findByLabelText("封面链接（可选）文件上传"), {
      target: { files: [file] },
    });
    await waitFor(() => expect(upload).toHaveBeenCalledWith("ACTIVITY_COVER", "IMAGE"));
    expect(screen.getByRole("button", { name: "保存活动" })).toHaveProperty("disabled", true);
    await page.getByRole("textbox", { name: "活动标题" }).click();
    await userEvent.keyboard("{Enter}");
  } finally {
    release?.();
  }
  await waitFor(() =>
    expect(screen.getByAltText("封面链接（可选）预览").getAttribute("src")).toBe(path),
  );
  await page.getByRole("button", { name: "保存活动" }).click();

  await waitFor(() =>
    expect(write.mock.calls).toEqual([[expect.objectContaining({ coverUrl: path })]]),
  );
});

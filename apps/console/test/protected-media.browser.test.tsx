import { cleanup, render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupWorker } from "msw/browser";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { ProtectedMediaPreview } from "../src/lib/protected-media-preview";

const server = setupWorker();
const png = Uint8Array.from(
  atob(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lPBDdAAAAABJRU5ErkJggg==",
  ),
  (char) => char.charCodeAt(0),
);
beforeAll(() => server.start({ quiet: true, onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.stop());

it("读取私有 PNG 应携带会话与审核城市并禁止 HTTP 缓存，卸载时销毁临时地址", async () => {
  const requests = vi.fn();
  const revoke = vi.spyOn(URL, "revokeObjectURL");
  server.use(
    http.get("*/api/v1/review/reports/:id/evidences/:asset/content", ({ request }) => {
      requests(request.credentials, request.cache, request.headers.get("X-City-Code"));
      return new HttpResponse(png, { headers: { "Content-Type": "image/png" } });
    }),
  );
  const view = render(
    <ProtectedMediaPreview
      city="cd"
      source={{ kind: "evidence", assetId: "e1", reportId: "r1" }}
      title="私有凭证"
    />,
  );

  const image = await screen.findByRole("img", { name: "私有凭证" });
  const url = image.getAttribute("src");
  expect(url).toMatch(/^blob:/);
  expect(requests).toHaveBeenCalledWith("include", "no-store", "cd");
  view.unmount();

  expect(revoke).toHaveBeenCalledWith(url);
});

it("切换实拍对象时应释放上一份 Blob 并按新城市请求原件", async () => {
  const revoke = vi.spyOn(URL, "revokeObjectURL");
  const shots = vi.fn();
  server.use(
    http.get(
      "*/api/v1/review/cities/:city/listings/:id/real-shots/:media/original",
      ({ request, params }) => {
        shots(request.headers.get("X-City-Code"), params.media);
        return new HttpResponse(png, { headers: { "Content-Type": "image/png" } });
      },
    ),
  );
  const view = render(
    <ProtectedMediaPreview
      city="cd"
      cityPath
      source={{ kind: "shot", listingId: "l1", mediaId: "m1", variant: "original" }}
      title="第一份"
    />,
  );
  const first = (await screen.findByRole("img", { name: "第一份" })).getAttribute("src");

  view.rerender(
    <ProtectedMediaPreview
      city="bj"
      cityPath
      source={{ kind: "shot", listingId: "l2", mediaId: "m2", variant: "original" }}
      title="第二份"
    />,
  );
  const next = (await screen.findByRole("img", { name: "第二份" })).getAttribute("src");

  expect(revoke).toHaveBeenCalledWith(first);
  expect(next).not.toBe(first);
  expect(shots.mock.calls).toEqual([
    ["cd", "m1"],
    ["bj", "m2"],
  ]);
});

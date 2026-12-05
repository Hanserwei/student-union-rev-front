import { Blob, File } from "node:buffer";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { catalogServer, listingFixture } from "./catalog-fixtures";
import { deferred } from "./deferred";
import { renderRoute } from "./render-route";

const server = catalogServer();
const listingPath = `/api/v1/admin/listings/${listingFixture.id}`;
const editor = `/admin/listings/${listingFixture.id}?cityCode=cd&tab=profile`;
const existing = "https://media.example.org/cover.jpg";
const imageUrl = "https://media.example.org/side.png";
const videoUrl = "https://media.example.org/clip.mp4";
const lastUrl = "https://media.example.org/back.webp";

beforeEach(async () => {
  // jsdom 的 FormData 与 Fetch 不兼容，使用传输层的实现发送真实的 multipart 附件。
  const parts = await new Response("", {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  }).formData();
  vi.stubGlobal("FormData", parts.constructor);
  vi.stubGlobal("File", File);
  vi.stubGlobal("Blob", Blob);
});
afterEach(() => vi.unstubAllGlobals());

async function selectFiles(...files: File[]): Promise<void> {
  const input = await screen.findByLabelText<HTMLInputElement>("上传公开媒体文件");
  expect(input.multiple).toBe(true);
  fireEvent.change(input, { target: { files } });
}

function mediaRow(index: number): ReturnType<typeof within> {
  return within(screen.getByRole("group", { name: `第 ${index} 项` }));
}

it("一次选择图片和视频后按顺序追加到已有媒体，并随档案保存", async () => {
  const saved = vi.fn();
  const uploads = vi.fn();
  server.use(
    http.get(`*${listingPath}`, () =>
      HttpResponse.json({
        ...listingFixture,
        publicMedia: [{ mediaType: "IMAGE", url: existing, sortOrder: 8 }],
      }),
    ),
    http.post("*/api/v1/admin/media/public", async ({ request }) => {
      const body = await request.formData();
      const file = body.get("file");
      if (!file || typeof file === "string") return new HttpResponse(null, { status: 400 });
      uploads(file.name, body.get("mediaType"), body.get("usage"));
      const url = new URL(file.name, "https://media.example.org/").href;
      return HttpResponse.json({ url, sizeBytes: file.size }, { status: 201 });
    }),
    http.put(`*${listingPath}`, async ({ request }) => {
      saved(await request.json());
      return HttpResponse.json({ id: listingFixture.id, version: 4 });
    }),
  );
  await renderRoute(editor);

  await selectFiles(
    new File(["png"], "side.png", { type: "image/png" }),
    new File(["mp4"], "clip.mp4", { type: "video/mp4" }),
    new File(["webp"], "back.webp", { type: "image/webp" }),
  );
  const saveButton = screen.getByRole<HTMLButtonElement>("button", { name: "保存档案资料" });
  await waitFor(() => expect(saveButton.disabled).toBe(false));
  fireEvent.click(saveButton);

  await waitFor(() =>
    expect(saved).toHaveBeenCalledWith(
      expect.objectContaining({
        expectedVersion: listingFixture.version,
        publicMedia: [
          { mediaType: "IMAGE", url: existing, thumbnailUrl: null, sortOrder: 8 },
          { mediaType: "IMAGE", url: imageUrl, thumbnailUrl: null, sortOrder: 9 },
          { mediaType: "VIDEO", url: videoUrl, thumbnailUrl: null, sortOrder: 10 },
          { mediaType: "IMAGE", url: lastUrl, thumbnailUrl: null, sortOrder: 11 },
        ],
      }),
    ),
  );
  expect(uploads.mock.calls).toEqual([
    ["side.png", "IMAGE", "LISTING_PUBLIC"],
    ["clip.mp4", "VIDEO", "LISTING_PUBLIC"],
    ["back.webp", "IMAGE", "LISTING_PUBLIC"],
  ]);
});

it("批次中第二个文件仍在上传时不能保存档案", async () => {
  const videoStarted = deferred();
  const videoFinished = deferred();
  server.use(
    http.post("*/api/v1/admin/media/public", async ({ request }) => {
      const body = await request.formData();
      if (body.get("mediaType") === "IMAGE") {
        return HttpResponse.json({ url: imageUrl, sizeBytes: 3 }, { status: 201 });
      }
      videoStarted.resolve();
      await videoFinished.promise;
      return HttpResponse.json({ url: videoUrl, sizeBytes: 3 }, { status: 201 });
    }),
  );
  await renderRoute(editor);
  await selectFiles(
    new File(["png"], "side.png", { type: "image/png" }),
    new File(["mp4"], "clip.mp4", { type: "video/mp4" }),
  );
  const saveButton = screen.getByRole<HTMLButtonElement>("button", { name: "保存档案资料" });
  try {
    await videoStarted.promise;
    expect(saveButton.disabled).toBe(true);
    expect(screen.getByRole("button", { name: /上传中 2 \/ 2/ })).toBeDefined();
  } finally {
    videoFinished.resolve();
  }

  await waitFor(() => expect(saveButton.disabled).toBe(false));
});

it("两张超限图片只显示一条提示，同批有效图片仍会上传", async () => {
  const uploads: string[] = [];
  server.use(
    http.post("*/api/v1/admin/media/public", async ({ request }) => {
      const file = (await request.formData()).get("file");
      if (!file || typeof file === "string") return new HttpResponse(null, { status: 400 });
      uploads.push(file.name);
      return HttpResponse.json({ url: imageUrl, sizeBytes: file.size }, { status: 201 });
    }),
  );
  await renderRoute(editor);
  const tooLarge = new Uint8Array(10 * 1024 * 1024 + 1);

  await selectFiles(
    new File([tooLarge], "oversized-1.png", { type: "image/png" }),
    new File(["png"], "side.png", { type: "image/png" }),
    new File([tooLarge], "oversized-2.png", { type: "image/png" }),
  );

  const summary = await screen.findByText("2 个文件未上传。图片不能超过 10 MB。");
  expect(summary).toHaveProperty("role", "alert");
  expect(mediaRow(1).getByLabelText("媒体链接")).toHaveProperty("value", imageUrl);
  expect(screen.queryByRole("button", { name: /重试/ })).toBeNull();
  expect(uploads).toEqual(["side.png"]);
});

it("服务端上传失败后可重新选择同一个文件，仍可复制追踪编号", async () => {
  const upload = vi.fn();
  server.use(
    http.post("*/api/v1/admin/media/public", async ({ request }) => {
      const file = (await request.formData()).get("file");
      if (!file || typeof file === "string") return new HttpResponse(null, { status: 400 });
      upload(file.name);
      if (upload.mock.calls.length === 1) {
        return HttpResponse.json(
          { status: 503, traceId: "upload-test", detail: "上游内部错误" },
          { status: 503, headers: { "Content-Type": "application/problem+json" } },
        );
      }
      return HttpResponse.json({ url: videoUrl, sizeBytes: file.size }, { status: 201 });
    }),
  );
  await renderRoute(editor);
  const video = new File(["mp4"], "clip.mp4", { type: "video/mp4" });
  await selectFiles(video);
  await screen.findByText("1 个文件未上传。上传服务暂时不可用。");
  expect(screen.getByRole("button", { name: "复制追踪编号" })).toBeDefined();
  expect(screen.queryByText("上游内部错误")).toBeNull();

  await selectFiles(video);

  await waitFor(() =>
    expect(mediaRow(1).getByLabelText("媒体链接")).toHaveProperty("value", videoUrl),
  );
  expect(screen.queryByText(/文件未上传/)).toBeNull();
  expect(upload.mock.calls).toEqual([["clip.mp4"], ["clip.mp4"]]);
});

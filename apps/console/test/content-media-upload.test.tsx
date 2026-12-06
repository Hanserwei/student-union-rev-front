import { Blob, File } from "node:buffer";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { contentServer, id } from "./content-fixtures";
import { deferred } from "./deferred";
import { renderRoute } from "./render-route";

const server = contentServer();
const coverPath =
  "/api/v1/public/media/content-cover/2026/12/12345678-90ab-4cde-8f12-34567890abcd.jpg";
const videoPath =
  "/api/v1/public/media/content-cover/2026/12/12345678-90ab-4cde-8f12-34567890abce.mp4";
const entertainment = {
  id,
  cityCode: "cd",
  title: "周末影厅精选",
  summary: "环境与片单实探",
  body: "实探正文内容",
  category: "PRIVATE_CINEMA" as const,
  featured: false,
  publishStatus: "DRAFT" as const,
  version: 2,
};

beforeEach(async () => {
  // jsdom 和 Node fetch 的 File/FormData 实现不同，统一为传输层实现以保留 multipart 附件。
  const parts = await new Response("", {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  }).formData();
  vi.stubGlobal("FormData", parts.constructor);
  vi.stubGlobal("File", File);
  vi.stubGlobal("Blob", Blob);
  server.use(
    http.get("*/api/v1/admin/content/entertainments/:id", () => HttpResponse.json(entertainment)),
  );
});
afterEach(() => vi.unstubAllGlobals());

it("娱乐文章支持直传封面和附加视频并以同源公开路径提交保存", async () => {
  const uploads: unknown[] = [];
  const saved = vi.fn();
  server.use(
    http.post("*/api/v1/admin/media/public", async ({ request }) => {
      const form = await request.formData();
      const mediaType = form.get("mediaType");
      const file = form.get("file");
      uploads.push({
        usage: form.get("usage"),
        mediaType,
        csrf: request.headers.get("X-XSRF-TOKEN"),
        file:
          file && typeof file !== "string"
            ? { name: file.name, type: file.type, bytes: Array.from(await file.bytes()) }
            : file,
      });
      return HttpResponse.json(
        {
          mediaType,
          url: mediaType === "VIDEO" ? videoPath : coverPath,
          thumbnailUrl: null,
          sizeBytes: 256,
        },
        { status: 201 },
      );
    }),
    http.put("*/api/v1/admin/content/entertainments/:id", async ({ request }) => {
      saved(await request.json());
      return HttpResponse.json({ id, version: 3 });
    }),
    http.get("*/api/v1/admin/content/entertainments", () =>
      HttpResponse.json({ items: [{ ...entertainment, version: 3 }], totalElements: 1 }),
    ),
  );

  await renderRoute(`/admin/content/entertainments/${id}`);
  fireEvent.click(await screen.findByLabelText("封面地址"));

  const cover = new File([new Uint8Array([1, 2, 3])], "cover.jpg", { type: "image/jpeg" });
  fireEvent.change(await screen.findByLabelText("封面地址文件上传"), {
    target: { files: [cover] },
  });

  await waitFor(() =>
    expect(screen.getByAltText("封面地址预览")).toHaveProperty(
      "src",
      expect.stringContaining(coverPath),
    ),
  );

  const video = new File([new Uint8Array([4, 5, 6])], "clip.mp4", { type: "video/mp4" });
  fireEvent.change(screen.getByLabelText("上传附加媒体文件"), { target: { files: [video] } });

  await waitFor(() =>
    expect(screen.getByLabelText("媒体地址 1")).toHaveProperty("value", videoPath),
  );

  fireEvent.click(screen.getByRole("button", { name: "保存娱乐文章" }));

  await screen.findByRole("link", { name: entertainment.title });
  expect(saved).toHaveBeenCalledWith(
    expect.objectContaining({
      coverUrl: coverPath,
      expectedVersion: 2,
      media: [{ mediaType: "VIDEO", url: videoPath, thumbnailUrl: null }],
    }),
  );
  expect(uploads).toEqual([
    {
      usage: "CONTENT_COVER",
      mediaType: "IMAGE",
      csrf: "console-test",
      file: { name: "cover.jpg", type: "image/jpeg", bytes: [1, 2, 3] },
    },
    {
      usage: "CONTENT_COVER",
      mediaType: "VIDEO",
      csrf: "console-test",
      file: { name: "clip.mp4", type: "video/mp4", bytes: [4, 5, 6] },
    },
  ]);
});

it("封面上传完成前不能保存娱乐文章", async () => {
  const uploadStarted = deferred();
  const completeUpload = deferred();
  server.use(
    http.post("*/api/v1/admin/media/public", async () => {
      uploadStarted.resolve();
      await completeUpload.promise;
      return HttpResponse.json({ url: coverPath, sizeBytes: 3 }, { status: 201 });
    }),
  );
  await renderRoute(`/admin/content/entertainments/${id}`);
  const save = await screen.findByRole<HTMLButtonElement>("button", { name: "保存娱乐文章" });
  const cover = new File(["jpg"], "cover.jpg", { type: "image/jpeg" });

  fireEvent.click(screen.getByLabelText("封面地址"));
  fireEvent.change(await screen.findByLabelText("封面地址文件上传"), {
    target: { files: [cover] },
  });
  try {
    await uploadStarted.promise;

    expect(save.disabled).toBe(true);
  } finally {
    completeUpload.resolve();
  }

  await waitFor(() => expect(save.disabled).toBe(false));
});

it("上传附加视频期间移除前一项后仍回填原条目", async () => {
  const uploadStarted = deferred();
  const completeUpload = deferred();
  server.use(
    http.get("*/api/v1/admin/content/entertainments/:id", () =>
      HttpResponse.json({
        ...entertainment,
        media: [
          { mediaType: "IMAGE", url: "https://media.example.org/first.jpg" },
          { mediaType: "IMAGE", url: "https://media.example.org/second.jpg" },
        ],
      }),
    ),
    http.post("*/api/v1/admin/media/public", async () => {
      uploadStarted.resolve();
      await completeUpload.promise;
      return HttpResponse.json({ url: videoPath, sizeBytes: 3 }, { status: 201 });
    }),
  );
  await renderRoute(`/admin/content/entertainments/${id}`);
  const fileInput = await screen.findByLabelText("上传第 2 项附加媒体");
  const video = new File(["mp4"], "clip.mp4", { type: "video/mp4" });

  fireEvent.change(fileInput, { target: { files: [video] } });
  try {
    await uploadStarted.promise;
    fireEvent.click(screen.getByRole("button", { name: "移除媒体 1" }));
  } finally {
    completeUpload.resolve();
  }

  await waitFor(() =>
    expect(screen.getByLabelText("媒体地址 1")).toHaveProperty("value", videoPath),
  );
  expect(screen.queryByLabelText("媒体地址 2")).toBeNull();
});

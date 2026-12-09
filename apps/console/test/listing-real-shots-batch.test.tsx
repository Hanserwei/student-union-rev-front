import { Blob, File } from "node:buffer";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { catalogServer, listingFixture } from "./catalog-fixtures";
import { renderRoute } from "./render-route";

const server = catalogServer();
const route = `/admin/listings/${listingFixture.id}?cityCode=cd&tab=media`;
const shotPath = `*/api/v1/admin/listings/${listingFixture.id}/real-shots`;
const shotOneId = "11111111-1111-4111-8111-111111111111";
const shotTwoId = "22222222-2222-4222-8222-222222222222";

beforeEach(async () => {
  const parts = await new Response("", {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  }).formData();
  vi.stubGlobal("FormData", parts.constructor);
  vi.stubGlobal("File", File);
  vi.stubGlobal("Blob", Blob);
});
afterEach(() => vi.unstubAllGlobals());

it("切换多文件再返回单文件时缩略图控件与待提交表单同步清空", async () => {
  await renderRoute(route);
  const input = await screen.findByLabelText(/实拍原件/);
  const thumbnail = screen.getByLabelText<HTMLInputElement>(/缩略图（可选/);
  const files = ["a.jpg", "b.jpg"].map((name) => new File(["1"], name, { type: "image/jpeg" }));
  fireEvent.change(thumbnail, { target: { files: files.slice(0, 1) } });

  fireEvent.change(input, { target: { files } });
  fireEvent.change(input, { target: { files: files.slice(0, 1) } });

  const current = screen.getByLabelText<HTMLInputElement>(/缩略图（可选/);
  expect(current.disabled).toBe(false);
  expect(current.files).toHaveLength(0);
});

it("会员实拍支持全选与批量删除，单次提交 expectedVersion 与 mediaIds 并在 409 冲突后刷新重试", async () => {
  let version = 3;
  let shots = [
    { id: shotOneId, sortOrder: 0, mediaType: "IMAGE" as const, hasThumbnail: false },
    { id: shotTwoId, sortOrder: 1, mediaType: "VIDEO" as const, hasThumbnail: true },
  ];
  const calls: { body: unknown; cityHeader: string | null }[] = [];

  server.use(
    http.get(`*/api/v1/admin/listings/${listingFixture.id}`, () =>
      HttpResponse.json({ ...listingFixture, version, memberMedia: shots }),
    ),
    http.post(`${shotPath}/batch-delete`, async ({ request }) => {
      const body = await request.json();
      calls.push({ body, cityHeader: request.headers.get("X-City-Code") });
      if (calls.length === 1) {
        version = 5;
        return HttpResponse.json(
          { code: "CONFLICT", detail: "档案已被他人修改" },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        );
      }
      version = 6;
      shots = [];
      return HttpResponse.json({ id: listingFixture.id, version });
    }),
  );

  await renderRoute(route);
  const selectAll = await screen.findByRole("checkbox", { name: "全选" });
  fireEvent.click(selectAll);

  const batchDeleteButton = screen.getByRole("button", { name: "批量删除所选（2）" });
  fireEvent.click(batchDeleteButton);

  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByText(/删除实拍将使已有核验结论失效/)).toBeDefined();
  fireEvent.click(dialog.getByRole("button", { name: "确认批量删除" }));

  // 首次提交触发 409 冲突，点击刷新最新数据并等待视图以新版本重挂载后重试
  const reload = await dialog.findByRole("button", { name: "重新加载最新版本" });
  expect(dialog.getByRole("button", { name: "确认批量删除" })).toHaveProperty("disabled", true);
  fireEvent.click(reload);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await waitFor(() =>
    expect(screen.getByRole("checkbox", { name: "全选" })).toHaveProperty("checked", false),
  );

  fireEvent.click(screen.getByRole("checkbox", { name: "全选" }));
  fireEvent.click(screen.getByRole("button", { name: "批量删除所选（2）" }));
  const retryDialog = within(await screen.findByRole("dialog"));
  fireEvent.click(retryDialog.getByRole("button", { name: "确认批量删除" }));

  await waitFor(() =>
    expect(calls).toEqual([
      {
        body: { cityCode: "cd", expectedVersion: 3, mediaIds: [shotOneId, shotTwoId] },
        cityHeader: null,
      },
      {
        body: { cityCode: "cd", expectedVersion: 5, mediaIds: [shotOneId, shotTwoId] },
        cityHeader: null,
      },
    ]),
  );
  expect(await screen.findByText("此档案暂无会员实拍。")).toBeDefined();
});

it("多文件串行上传会员实拍时应依次衔接最新版本号，完成后刷新视图", async () => {
  let version = 3;
  const uploadedShots: {
    id: string;
    sortOrder: number;
    mediaType: "IMAGE" | "VIDEO";
    hasThumbnail: boolean;
  }[] = [];
  const received: { fileName: string | null; expectedVersion: string | null }[] = [];

  server.use(
    http.get(`*/api/v1/admin/listings/${listingFixture.id}`, () =>
      HttpResponse.json({ ...listingFixture, version, memberMedia: uploadedShots }),
    ),
    http.post(shotPath, async ({ request }) => {
      const parts = await request.formData();
      const file = parts.get("file");
      const fileName = typeof file === "string" ? null : (file?.name ?? null);
      const expectedVersion = String(parts.get("expectedVersion"));
      received.push({ fileName, expectedVersion });
      version += 1;
      uploadedShots.push({
        id: `shot-${version}`,
        sortOrder: uploadedShots.length,
        mediaType: "IMAGE",
        hasThumbnail: false,
      });
      return HttpResponse.json({ mediaId: `shot-${version}`, version });
    }),
  );

  await renderRoute(route);
  const input = await screen.findByLabelText(/实拍原件/);
  fireEvent.change(input, {
    target: {
      files: [
        new File(["img1"], "a.jpg", { type: "image/jpeg" }),
        new File(["img2"], "b.png", { type: "image/png" }),
      ],
    },
  });

  fireEvent.click(screen.getByRole("button", { name: "上传会员实拍（2 个）" }));

  await waitFor(() =>
    expect(received).toEqual([
      { fileName: "a.jpg", expectedVersion: "3" },
      { fileName: "b.png", expectedVersion: "4" },
    ]),
  );
  expect(await screen.findByText("排序 1")).toBeDefined();
});

it("多文件串行上传中途失败时应立即中断后续文件、展示已完成与失败明细并刷新详情", async () => {
  let version = 3;
  let detailReads = 0;
  const receivedFiles: string[] = [];

  server.use(
    http.get(`*/api/v1/admin/listings/${listingFixture.id}`, () => {
      detailReads += 1;
      return HttpResponse.json({ ...listingFixture, version, memberMedia: [] });
    }),
    http.post(shotPath, async ({ request }) => {
      const parts = await request.formData();
      const file = parts.get("file");
      const fileName = typeof file === "string" ? "" : (file?.name ?? "");
      receivedFiles.push(fileName);
      if (receivedFiles.length === 1) {
        version = 4;
        return HttpResponse.json({ mediaId: shotOneId, version });
      }
      return HttpResponse.json(
        { code: "BUSINESS_ERROR", detail: "文件格式损坏" },
        { status: 400, headers: { "Content-Type": "application/problem+json" } },
      );
    }),
  );

  await renderRoute(route);
  const input = await screen.findByLabelText(/实拍原件/);
  const readsBeforeUpload = detailReads;

  fireEvent.change(input, {
    target: {
      files: [
        new File(["1"], "first.jpg", { type: "image/jpeg" }),
        new File(["2"], "second.jpg", { type: "image/jpeg" }),
        new File(["3"], "third.jpg", { type: "image/jpeg" }),
      ],
    },
  });
  fireEvent.click(screen.getByRole("button", { name: "上传会员实拍（3 个）" }));

  expect(await screen.findByText("多文件上传中断：已完成 1 / 3 个")).toBeDefined();
  expect(screen.getByText("first.jpg")).toBeDefined();
  expect(screen.getByText(/second\.jpg（文件格式损坏）/)).toBeDefined();
  expect(screen.getByText("third.jpg")).toBeDefined();
  expect(receivedFiles).toEqual(["first.jpg", "second.jpg"]);
  await waitFor(() => expect(detailReads).toBeGreaterThan(readsBeforeUpload));
});

it("多文件上传收到 503 时明细隐藏服务端诊断并提供追踪编号", async () => {
  server.use(
    http.post(shotPath, () =>
      HttpResponse.json(
        { code: "SERVICE_UNAVAILABLE", detail: "仅供排障的存储诊断", traceId: "trace-shot-503" },
        { status: 503, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  await renderRoute(route);
  const files = ["a.jpg", "b.jpg"].map((name) => new File(["1"], name, { type: "image/jpeg" }));
  fireEvent.change(await screen.findByLabelText(/实拍原件/), { target: { files } });

  fireEvent.click(screen.getByRole("button", { name: "上传会员实拍（2 个）" }));

  expect(await screen.findByText("多文件上传中断：已完成 0 / 2 个")).toBeDefined();
  expect(screen.queryByText(/仅供排障的存储诊断/)).toBeNull();
  expect(screen.getByText("trace-shot-503")).toBeDefined();
});

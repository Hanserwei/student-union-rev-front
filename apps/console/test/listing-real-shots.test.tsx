import { Blob, File } from "node:buffer";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { catalogServer, listingFixture } from "./catalog-fixtures";
import { renderRoute } from "./render-route";

const server = catalogServer();
const route = `/admin/listings/${listingFixture.id}?cityCode=cd&tab=media`;
const shotPath = `*/api/v1/admin/listings/${listingFixture.id}/real-shots`;
beforeEach(async () => {
  // jsdom 和 Node fetch 的 File 系列实现不同，使用传输层的 FormData 保留原始附件。
  const parts = await new Response("", {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  }).formData();
  vi.stubGlobal("FormData", parts.constructor);
  vi.stubGlobal("File", File);
  vi.stubGlobal("Blob", Blob);
});
afterEach(() => vi.unstubAllGlobals());
it.each([
  ["image/jpeg", 10, "图片不能超过 10 MB。"],
  ["video/mp4", 50, "视频不能超过 50 MB。"],
] as const)("上传超限 %s 时应显示体积提示并阻止请求", async (type, mib, message) => {
  const uploaded = vi.fn();
  server.use(
    http.post(shotPath, () => {
      uploaded();
      return HttpResponse.json({ version: 4 });
    }),
  );
  await renderRoute(route);
  const file = new File([new Uint8Array(mib * 1024 * 1024 + 1)], "large", { type });
  fireEvent.change(await screen.findByLabelText(/实拍原件/), { target: { files: [file] } });
  fireEvent.click(screen.getByRole("button", { name: "上传会员实拍" }));
  expect(await screen.findByText(message)).toBeDefined();
  expect(uploaded).not.toHaveBeenCalled();
});
it("原件和缩略图应以 multipart 上传，删除时应使用上传回执的新版本", async () => {
  let version = 3;
  const uploaded = vi.fn(),
    removed = vi.fn();
  server.use(
    http.get(`*/api/v1/admin/listings/${listingFixture.id}`, () =>
      HttpResponse.json({
        ...listingFixture,
        version,
        memberMedia:
          version === 4
            ? [{ id: "asset", sortOrder: 0, mediaType: "VIDEO", hasThumbnail: true }]
            : [],
      }),
    ),
    http.post(shotPath, async ({ request }) => {
      const parts = await request.formData();
      const file = parts.get("file"),
        thumbnail = parts.get("thumbnail");
      uploaded(
        parts.get("cityCode"),
        parts.get("expectedVersion"),
        parts.get("mediaType"),
        parts.get("sortOrder"),
        typeof file === "string" ? null : file?.name,
        typeof thumbnail === "string" ? null : thumbnail?.name,
        request.headers.get("X-City-Code"),
      );
      version = 4;
      return HttpResponse.json({ mediaId: "asset", version });
    }),
    http.delete(`${shotPath}/asset`, ({ request }) => {
      removed(new URL(request.url).searchParams.get("expectedVersion"));
      version = 5;
      return HttpResponse.json({ version });
    }),
  );
  await renderRoute(route);
  expect(await screen.findByLabelText(/实拍原件/)).toBeDefined();
  expect(screen.queryByLabelText("实拍排序")).toBeNull();
  fireEvent.change(screen.getByLabelText(/实拍原件/), {
    target: { files: [new File(["data"], "sample.mp4", { type: "video/mp4" })] },
  });
  fireEvent.change(screen.getByLabelText(/缩略图（可选/), {
    target: { files: [new File(["preview"], "cover.png", { type: "image/png" })] },
  });
  fireEvent.click(screen.getByRole("button", { name: "上传会员实拍" }));
  await waitFor(() =>
    expect(uploaded).toHaveBeenCalledWith(
      "cd",
      "3",
      "VIDEO",
      null,
      "sample.mp4",
      "cover.png",
      null,
    ),
  );
  fireEvent.click(await screen.findByRole("button", { name: "删除实拍" }));
  await waitFor(() => expect(removed).toHaveBeenCalledWith("4"));
  expect(await screen.findByText("此档案暂无会员实拍。")).toBeDefined();
});
it("删除回执的新版本先于详情可见时，应等到刷新取得完整新版才恢复编辑", async () => {
  let latest = false;
  server.use(
    http.get(`*/api/v1/admin/listings/${listingFixture.id}`, () =>
      HttpResponse.json({
        ...listingFixture,
        version: latest ? 4 : 3,
        memberMedia: latest
          ? []
          : [{ id: "asset", sortOrder: 0, mediaType: "IMAGE", hasThumbnail: false }],
      }),
    ),
    http.delete(`${shotPath}/asset`, () => HttpResponse.json({ version: 4 })),
  );
  await renderRoute(route);
  fireEvent.click(await screen.findByRole("button", { name: "删除实拍" }));
  const reload = await screen.findByRole("button", { name: "重新加载最新版本" });
  expect(screen.queryByRole("button", { name: "上传会员实拍" })).toBeNull();
  latest = true;
  fireEvent.click(reload);
  expect(await screen.findByText("此档案暂无会员实拍。")).toBeDefined();
});

it("存在多条会员实拍时可进入调整顺序模式提交完整 orderedMediaIds，并在 409 冲突后刷新重试", async () => {
  const firstId = "11111111-1111-4111-8111-111111111111";
  const secondId = "22222222-2222-4222-8222-222222222222";
  let version = 3;
  let shots = [
    { id: firstId, sortOrder: 0, mediaType: "IMAGE" as const, hasThumbnail: false },
    { id: secondId, sortOrder: 1, mediaType: "VIDEO" as const, hasThumbnail: true },
  ];
  const calls: { body: unknown; cityHeader: string | null }[] = [];
  server.use(
    http.get(`*/api/v1/admin/listings/${listingFixture.id}`, () =>
      HttpResponse.json({ ...listingFixture, version, memberMedia: shots }),
    ),
    http.patch(`${shotPath}/order`, async ({ request }) => {
      const body = await request.json();
      calls.push({ body, cityHeader: request.headers.get("X-City-Code") });
      if (calls.length === 1) {
        version = 5;
        return HttpResponse.json(
          { code: "CONFLICT", detail: "档案版本已更新" },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        );
      }
      version = 6;
      shots = [
        { id: secondId, sortOrder: 0, mediaType: "VIDEO", hasThumbnail: true },
        { id: firstId, sortOrder: 1, mediaType: "IMAGE", hasThumbnail: false },
      ];
      return HttpResponse.json({ version });
    }),
  );

  await renderRoute(route);
  fireEvent.click(await screen.findByRole("button", { name: "调整顺序" }));
  const saveButton = screen.getByRole("button", { name: "保存排序" });
  expect(saveButton).toHaveProperty("disabled", true);

  fireEvent.click(screen.getByRole("button", { name: "上移 实拍视频 #2" }));
  expect(saveButton).toHaveProperty("disabled", false);
  fireEvent.click(saveButton);

  expect(await screen.findByText("列表顺序或数据已被他人修改")).toBeDefined();
  expect(screen.getByRole("button", { name: "保存排序" })).toHaveProperty("disabled", true);
  expect(screen.getByRole("button", { name: "重置顺序" })).toHaveProperty("disabled", true);
  fireEvent.click(screen.getByRole("button", { name: "取消" }));
  expect(screen.getByRole("button", { name: "调整顺序" })).toHaveProperty("disabled", true);
  expect(screen.getByRole("button", { name: "上传会员实拍" })).toHaveProperty("disabled", true);
  fireEvent.click(screen.getByRole("button", { name: "刷新最新顺序" }));

  await waitFor(() =>
    expect(screen.getByRole("button", { name: "调整顺序" })).toHaveProperty("disabled", false),
  );
  fireEvent.click(screen.getByRole("button", { name: "调整顺序" }));
  fireEvent.click(screen.getByRole("button", { name: "上移 实拍视频 #2" }));
  fireEvent.click(screen.getByRole("button", { name: "保存排序" }));

  await waitFor(() =>
    expect(calls).toEqual([
      {
        body: { cityCode: "cd", expectedVersion: 3, orderedMediaIds: [secondId, firstId] },
        cityHeader: null,
      },
      {
        body: { cityCode: "cd", expectedVersion: 5, orderedMediaIds: [secondId, firstId] },
        cityHeader: null,
      },
    ]),
  );
  expect(await screen.findByRole("button", { name: "调整顺序" })).toBeDefined();
});

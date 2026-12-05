import { Blob, File } from "node:buffer";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { catalogServer, listingFixture } from "./catalog-fixtures";
import { chooseOption } from "./choose-option";
import { deferred } from "./deferred";
import { renderRoute } from "./render-route";

const server = catalogServer();

beforeEach(async () => {
  // jsdom 和 Node fetch 的 File/FormData 实现不同，统一为传输层实现以保留 multipart 附件。
  const parts = await new Response("", {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  }).formData();
  vi.stubGlobal("FormData", parts.constructor);
  vi.stubGlobal("File", File);
  vi.stubGlobal("Blob", Blob);
});
afterEach(() => vi.unstubAllGlobals());

async function fillRequiredListingBase(): Promise<void> {
  await chooseOption("行政区", "锦江区");
  fireEvent.change(screen.getByLabelText("档案编号"), { target: { value: "CD-088" } });
  fireEvent.change(screen.getByLabelText("花名"), { target: { value: "清禾" } });
}

it("报价档位支持实时摘要显示，并可通过上移按钮重排提交顺序", async () => {
  const save = vi.fn();
  server.use(
    http.post("*/api/v1/admin/listings", async ({ request }) => {
      save(await request.json());
      return HttpResponse.json({ id: listingFixture.id, version: 1 }, { status: 201 });
    }),
  );

  await renderRoute("/admin/listings/new?cityCode=cd");
  await fillRequiredListingBase();
  fireEvent.click(screen.getByRole("button", { name: "添加档位" }));
  fireEvent.click(screen.getByRole("button", { name: "添加档位" }));

  const first = within(screen.getByRole("group", { name: "第 1 项" }));
  const second = within(screen.getByRole("group", { name: "第 2 项" }));
  fireEvent.change(first.getByLabelText("档位名称"), { target: { value: "标准单次" } });
  fireEvent.change(first.getByLabelText("金额"), { target: { value: "800" } });
  fireEvent.change(second.getByLabelText("档位名称"), { target: { value: "双次套餐" } });
  fireEvent.change(second.getByLabelText("金额"), { target: { value: "1500" } });
  fireEvent.change(second.getByLabelText("币种"), { target: { value: "usd" } });

  expect(screen.getByText("¥800")).toBeDefined();
  expect(screen.getByText("USD 1500")).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "上移第 2 项" }));
  fireEvent.click(screen.getByRole("button", { name: "创建档案" }));

  await waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        offers: [
          expect.objectContaining({
            label: "双次套餐",
            priceAmount: 1500,
            currency: "USD",
            sortOrder: 0,
          }),
          expect.objectContaining({ label: "标准单次", priceAmount: 800, sortOrder: 1 }),
        ],
      }),
    ),
  );
});

it("新增公开联系方式默认可用，关闭入口可用时应清空并禁用公开链接", async () => {
  const save = vi.fn();
  server.use(
    http.post("*/api/v1/admin/listings", async ({ request }) => {
      save(await request.json());
      return HttpResponse.json({ id: listingFixture.id, version: 1 }, { status: 201 });
    }),
  );

  await renderRoute("/admin/listings/new?cityCode=cd");
  await fillRequiredListingBase();
  fireEvent.click(screen.getByRole("button", { name: "添加联系入口" }));

  const urlInput = screen.getByLabelText("公开链接");
  expect(urlInput).toHaveProperty("disabled", false);

  fireEvent.change(screen.getByLabelText("入口名称"), { target: { value: "预约客服" } });
  fireEvent.change(urlInput, { target: { value: "https://t.me/demo_contact" } });
  fireEvent.click(screen.getByRole("switch", { name: "入口可用" }));

  expect(urlInput).toHaveProperty("disabled", true);
  expect(urlInput).toHaveProperty("value", "");

  fireEvent.click(screen.getByRole("button", { name: "创建档案" }));

  await waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        contacts: [
          expect.objectContaining({
            channel: "TELEGRAM",
            displayLabel: "预约客服",
            available: false,
            externalUrl: null,
          }),
        ],
      }),
    ),
  );
});

it("公开图片填写 HTTPS 地址后展示封面预览，移除后回到空态", async () => {
  await renderRoute("/admin/listings/new?cityCode=cd");
  fireEvent.click(screen.getByRole("button", { name: "手动添加链接" }));

  fireEvent.change(screen.getByLabelText("媒体链接"), {
    target: { value: "https://cdn.example.com/cover.webp" },
  });

  expect(screen.getByText("封面首图")).toBeDefined();
  const preview = screen.getByRole("img", { name: "公开媒体预览" });
  expect(preview.getAttribute("src")).toBe("https://cdn.example.com/cover.webp");

  fireEvent.click(screen.getByRole("button", { name: "移除媒体" }));

  expect(screen.getByText("尚未配置公开媒体，车库列表将显示默认占位图。")).toBeDefined();
});

it("新增媒体排在已有非连续排序值之后，无缩略图的视频不会成为封面", async () => {
  await renderRoute("/admin/listings/new?cityCode=cd");
  const add = screen.getByRole("button", { name: "手动添加链接" });
  fireEvent.click(add);
  await chooseOption("媒体类型", "视频");
  fireEvent.change(screen.getByLabelText("媒体链接"), {
    target: { value: "https://cdn.example.com/video.mp4" },
  });
  fireEvent.change(screen.getByLabelText("排序"), { target: { value: "20" } });

  fireEvent.click(add);
  const second = within(screen.getByRole("group", { name: "第 2 项" }));
  fireEvent.change(second.getByLabelText("媒体链接"), {
    target: { value: "https://cdn.example.com/cover.webp" },
  });

  expect(second.getByLabelText("排序")).toHaveProperty("value", "21");
  expect(second.getByText("封面首图")).toBeDefined();
});

it("新建档案时可直接上传公开图片并以同源媒体路径预览和提交", async () => {
  const localPath =
    "/api/v1/public/media/listing-public/2026/12/12345678-90ab-4cde-8f12-34567890abcd.webp";
  const uploadSeen = vi.fn();
  const save = vi.fn();
  const release = deferred();
  server.use(
    http.post("*/api/v1/admin/media/public", async ({ request }) => {
      const form = await request.formData();
      uploadSeen(form.get("usage"), form.get("mediaType"), request.headers.get("X-City-Code"));
      await release.promise;
      return HttpResponse.json(
        {
          mediaType: "IMAGE",
          url: localPath,
          thumbnailUrl: null,
          objectKey: "listing-public/2026/12/12345678-90ab-4cde-8f12-34567890abcd.webp",
          sizeBytes: 128,
        },
        { status: 201 },
      );
    }),
    http.post("*/api/v1/admin/listings", async ({ request }) => {
      save(await request.json());
      return HttpResponse.json({ id: listingFixture.id, version: 1 }, { status: 201 });
    }),
  );

  await renderRoute("/admin/listings/new?cityCode=cd");
  await fillRequiredListingBase();

  const file = new File([new Uint8Array([1, 2, 3])], "cover.webp", { type: "image/webp" });
  fireEvent.change(screen.getByLabelText("上传公开媒体文件"), { target: { files: [file] } });

  expect(screen.getByRole("button", { name: "创建档案" })).toHaveProperty("disabled", true);
  release.resolve();

  await waitFor(() => expect(uploadSeen).toHaveBeenCalledWith("LISTING_PUBLIC", "IMAGE", null));
  const preview = await screen.findByRole("img", { name: "公开媒体预览" });
  expect(preview.getAttribute("src")).toBe(localPath);

  fireEvent.click(screen.getByRole("button", { name: "创建档案" }));

  await waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        publicMedia: [
          expect.objectContaining({
            mediaType: "IMAGE",
            url: localPath,
            thumbnailUrl: null,
            sortOrder: 0,
          }),
        ],
      }),
    ),
  );
});

it("上传途中移动媒体时，回执应更新原条目的地址和类型", async () => {
  const url = "https://cdn.example.com/video.mp4";
  const release = deferred();
  server.use(
    http.post("*/api/v1/admin/media/public", async () => {
      await release.promise;
      return HttpResponse.json({ url, mediaType: "VIDEO", sizeBytes: 32 }, { status: 201 });
    }),
  );
  await renderRoute("/admin/listings/new?cityCode=cd");
  const add = screen.getByRole("button", { name: "手动添加链接" });
  fireEvent.click(add);
  fireEvent.click(add);
  const row = (ordinal: number) => within(screen.getByRole("group", { name: `第 ${ordinal} 项` }));
  const unchanged = "https://cdn.example.com/photo.webp";
  fireEvent.change(row(1).getByLabelText("媒体链接"), { target: { value: unchanged } });

  const file = new File([new Uint8Array([1, 2, 3])], "video.mp4", { type: "video/mp4" });
  fireEvent.change(row(2).getByLabelText("上传第 2 项公开媒体"), { target: { files: [file] } });
  fireEvent.click(row(2).getByRole("button", { name: "上移第 2 项" }));
  release.resolve();

  await waitFor(() => expect(row(1).getByLabelText("媒体链接")).toHaveProperty("value", url));
  expect(row(1).getByText("公开视频")).toBeDefined();
  expect(row(2).getByLabelText("媒体链接")).toHaveProperty("value", unchanged);
});

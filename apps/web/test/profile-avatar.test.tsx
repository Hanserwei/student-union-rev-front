import { Blob, File } from "node:buffer";
import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { account, identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();
const uploaded = "/api/v1/public/avatars/b3108d24-7a52-468d-993f-f14892033438";

it.each(["image/jpeg", "application/octet-stream"])(
  "手机选择 MIME 为 %s 的 JPEG 后上传并显示新头像",
  async (type) => {
    const nativeForm = await new Response("", {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    }).formData();
    // 在 jsdom 下让 Node fetch 编码和解析使用同一套二进制对象。
    vi.stubGlobal("FormData", nativeForm.constructor);
    vi.stubGlobal("Blob", Blob);
    vi.stubGlobal("File", File);
    let avatarUrl: string | null = null;
    const received = vi.fn();
    server.use(
      http.get("*/api/v1/me", () => HttpResponse.json({ ...account, avatarUrl })),
      http.put("*/api/v1/me/avatar", async ({ request }) => {
        const file = (await request.formData()).get("file");
        if (file && typeof file !== "string")
          received(file.name, file.type, await file.text(), request.headers.get("X-XSRF-TOKEN"));
        avatarUrl = uploaded;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await renderRoute("/me/profile");

    fireEvent.change(await screen.findByLabelText("选择头像文件"), {
      target: { files: [new File(["picture"], "photo.jpg", { type })] },
    });

    expect(await screen.findByText("头像已更新。")).toBeDefined();
    expect(screen.getByRole("img", { name: "当前头像" }).getAttribute("src")).toBe(uploaded);
    expect(received).toHaveBeenCalledWith("photo.jpg", type, "picture", "session-csrf");
  },
);

it.each([
  ["image/webp", 1, "请选择 JPEG 或 PNG 图片。"],
  ["image/png", 5 * 1024 * 1024 + 1, "头像文件不能为空，且不能超过 5 MiB。"],
] as const)("头像类型为 %s 且大小为 %i 字节时在本地提示错误", async (type, size, message) => {
  const upload = vi.fn(() => new HttpResponse(null, { status: 204 }));
  server.use(http.put("*/api/v1/me/avatar", upload));
  await renderRoute("/me/profile");

  fireEvent.change(await screen.findByLabelText("选择头像文件"), {
    target: { files: [new File([new Uint8Array(size)], "avatar", { type })] },
  });

  expect(await screen.findByText(message)).toBeDefined();
  expect(upload).not.toHaveBeenCalled();
});

it("已绑定且有头像的会员点按同步后才应用最近一次验证的 Telegram 头像", async () => {
  const telegram = { bound: true, avatarUrl: "https://example.org/telegram.jpg" };
  let avatarUrl: string | null = null;
  server.use(
    http.get("*/api/v1/me", () => HttpResponse.json({ ...account, avatarUrl, telegram })),
    http.post("*/api/v1/me/avatar/telegram", () => {
      avatarUrl = telegram.avatarUrl;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await renderRoute("/me/profile");
  const sync = await screen.findByRole("button", { name: "同步 Telegram 头像" });
  expect(screen.queryByRole("img", { name: "当前头像" })).toBeNull();

  fireEvent.click(sync);

  expect((await screen.findByRole("img", { name: "当前头像" })).getAttribute("src")).toBe(
    telegram.avatarUrl,
  );
});

it("已绑定但服务端没有 Telegram 头像时说明原因", async () => {
  server.use(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({ ...account, telegram: { bound: true, avatarUrl: null } }),
    ),
  );
  await renderRoute("/me/profile");

  expect(await screen.findByText("已绑定的 Telegram 账号没有可同步的头像。")).toBeDefined();
  expect(screen.queryByRole("button", { name: "同步 Telegram 头像" })).toBeNull();
});

it("公开头像只允许本站头像端点，不加载其他 API 路径", async () => {
  server.use(
    http.get("*/api/v1/me", () =>
      HttpResponse.json({
        ...account,
        avatarUrl: "/api/v1/me",
        telegram: { bound: false },
      }),
    ),
  );
  await renderRoute("/me/profile");

  expect(await screen.findByText("暂无头像")).toBeDefined();
  expect(screen.queryByRole("img", { name: "当前头像" })).toBeNull();
});

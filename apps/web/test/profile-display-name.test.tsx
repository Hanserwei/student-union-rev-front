import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { account, identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();

it("保存公开昵称时只提交昵称并刷新公开报告和会员资料", async () => {
  let displayName: string = account.displayName;
  let submitted: unknown;
  server.use(
    http.get("*/api/v1/me", () => HttpResponse.json({ ...account, displayName })),
    http.patch("*/api/v1/me/display-name", async ({ request }) => {
      submitted = await request.json();
      displayName = "小河🌱";
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const router = await renderRoute("/me/profile");
  const cache = router.options.context.queryClient;
  cache.setQueryData(["public", "cd", "report", "authored"], {});
  fireEvent.change(await screen.findByRole("textbox", { name: "公开昵称" }), {
    target: { value: "　小河🌱　" },
  });

  fireEvent.click(screen.getByRole("button", { name: "保存昵称" }));

  expect(await screen.findByText("公开昵称已更新。")).toBeDefined();
  expect(submitted).toEqual({ displayName: "小河🌱" });
  expect(cache.getQueryData(["me", "session"])).toMatchObject({
    username: account.username,
    displayName: "小河🌱",
  });
  expect(cache.getQueryState(["public", "cd", "report", "authored"])?.isInvalidated).toBe(true);
});

it("公开昵称与登录用户名相同时会员卡仍分两行展示自己的名字", async () => {
  server.use(
    http.get("*/api/v1/me", () => HttpResponse.json({ ...account, displayName: account.username })),
  );
  await renderRoute("/me");

  expect(await screen.findByRole("heading", { name: "river" })).toBeDefined();
  expect(screen.getByText("@river")).toBeDefined();
});

it("资料未返回昵称时，登录用户名仅出现在带 @ 的账号行", async () => {
  server.use(http.get("*/api/v1/me", () => HttpResponse.json({ ...account, displayName: "" })));
  await renderRoute("/me");

  expect(await screen.findByRole("heading", { name: "会员账号" })).toBeDefined();
  expect(screen.getByText("@river")).toBeDefined();
});

it("服务端拒绝公开昵称时将字段错误显示在昵称输入框", async () => {
  server.use(
    http.patch("*/api/v1/me/display-name", () =>
      HttpResponse.json(
        {
          status: 400,
          code: "VALIDATION_FAILED",
          detail: "部分字段无效",
          fieldErrors: [{ field: "displayName", message: "请更换公开昵称" }],
        },
        { status: 400, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  await renderRoute("/me/profile");
  const nickname = await screen.findByRole<HTMLInputElement>("textbox", { name: "公开昵称" });
  fireEvent.change(nickname, { target: { value: "大河" } });

  fireEvent.click(screen.getByRole("button", { name: "保存昵称" }));

  expect(await screen.findByText("请更换公开昵称")).toBeDefined();
  expect(nickname.getAttribute("aria-invalid")).toBe("true");
  expect(nickname.value).toBe("大河");
});

it("会员只能编辑公开昵称，登录用户名没有输入框和保存按钮", async () => {
  await renderRoute("/me/profile");
  expect(await screen.findByRole("textbox", { name: "公开昵称" })).toBeDefined();
  expect(screen.queryByRole("textbox", { name: /用户名/ })).toBeNull();
  expect(screen.queryByRole("button", { name: /保存用户名/ })).toBeNull();
});

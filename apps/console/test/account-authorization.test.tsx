import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { accountFixture, openForm, prefix } from "./account-fixture";
import { operationsServer } from "./operations-server";

const server = operationsServer();
it.each([401, 403])("资金写入返回 %i 后退出账本并重新核对会话", async (status) => {
  accountFixture(server);
  let revoked = false;
  server.use(
    http.get("*/api/v1/me", () =>
      revoked && status === 401
        ? new HttpResponse(null, { status: 401 })
        : HttpResponse.json({ roles: revoked ? ["REVIEWER"] : ["ADMIN"], favoriteCount: 0 }),
    ),
    http.post(`*${prefix}/adjustments`, () => {
      revoked = true;
      return new HttpResponse(null, { status });
    }),
  );
  await openForm();
  fireEvent.click(screen.getByRole("button", { name: "确认调账" }));
  if (status === 403)
    expect(await screen.findByRole("link", { name: "返回审核工作台" })).toBeDefined();
  else expect(await screen.findByRole("heading", { name: "控制台登录" })).toBeDefined();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByText("可用积分")).toBeNull();
});

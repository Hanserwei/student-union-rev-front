import { screen, waitFor } from "@testing-library/react";
import { expect, it } from "vitest";
import { clockDate, detail, detailPath, serveDetails, session } from "./fixtures/auction";
import { identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();
it("设备与服务器日期不同也能进入本场配置的延时窗", async () => {
  serveDetails(server);

  await renderRoute(detailPath);

  expect(
    await screen.findByText("最后 45 秒出价延长 20 秒，已延 20 秒 / 还可延 80 秒"),
  ).toBeDefined();
});

it("抵达截止点后只重新核对一次并展示服务器结算结果", async () => {
  let reads = 0;
  serveDetails(server, () => {
    reads++;
    return {
      ...detail,
      session: {
        ...session,
        effectiveEndsAt: clockDate,
        biddable: reads === 1,
        status: reads === 1 ? "ACTIVE" : "SETTLED",
      },
    };
  });

  await renderRoute(detailPath);

  expect(await screen.findByRole("heading", { name: "本场流拍" })).toBeDefined();
  await waitFor(() => expect(reads).toBe(2));
});

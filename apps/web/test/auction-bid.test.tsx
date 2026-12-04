import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import {
  bidsApi,
  detail,
  detailPath,
  eligibility,
  openBid,
  serveDetails,
  session,
} from "./fixtures/auction";
import { identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();

it("快捷加价仅冻结与本场已冻积分的差额", async () => {
  serveDetails(server);
  await renderRoute(detailPath);
  const form = within(await openBid());

  fireEvent.click(form.getByRole("button", { name: "+2 步长" }));

  expect(form.getByDisplayValue("110")).toBeDefined();
  expect(form.getByText("30 分")).toBeDefined();
  expect(form.getByText("170 分")).toBeDefined();
});

it("接受出价后播报实际冻结与延时并更新会员的本场资产", async () => {
  let submitted: unknown;
  serveDetails(server, () =>
    submitted
      ? {
          ...detail,
          eligibility: {
            ...eligibility,
            availablePoints: 180,
            myFrozenPoints: 100,
            myHighestBid: 100,
            minNextBidAmount: 105,
          },
          session: { ...session, highestBidAmount: 100, bidCount: 3 },
        }
      : detail,
  );
  server.use(
    http.post(bidsApi, async ({ request }) => {
      submitted = await request.json();
      return HttpResponse.json(
        {
          bidAmount: 100,
          incrementalFreezeAmount: 20,
          totalFrozenForSession: 100,
          triggeredExtensionSeconds: 15,
        } satisfies components["schemas"]["BidReceipt"],
        { status: 201 },
      );
    }),
  );
  await renderRoute(detailPath);
  const form = within(await openBid());

  fireEvent.click(form.getByRole("button", { name: "确认出价" }));

  expect(await screen.findByText("出价成功，本次新增冻结 20 分，已触发延时 +15 秒")).toBeDefined();
  const assets = within(await screen.findByRole("region", { name: "我的出价资格" }));
  expect(await assets.findByText("180")).toBeDefined();
  expect(submitted).toEqual({ bidAmount: 100 });
});

it.each([400, 409])("出价收到 HTTP %i 后重新读取最低价并保留字段提示", async (status) => {
  let changed = false;
  serveDetails(server, () =>
    changed ? { ...detail, eligibility: { ...eligibility, minNextBidAmount: 155 } } : detail,
  );
  server.use(
    http.post(bidsApi, () => {
      changed = true;
      return HttpResponse.json(
        {
          code: "CONFLICT",
          detail: "本场最低出价已变化",
          fieldErrors: [{ field: "bidAmount", message: "请核对最新金额" }],
        },
        { status, headers: { "Content-Type": "application/problem+json" } },
      );
    }),
  );
  await renderRoute(detailPath);
  const form = within(await openBid());

  fireEvent.click(form.getByRole("button", { name: "确认出价" }));

  await waitFor(() => expect(form.getByDisplayValue("155")).toBeDefined());
  expect(await form.findByText("请核对最新金额")).toBeDefined();
});

it("会员未绑定 Telegram 时展示服务端原因与账号安全入口", async () => {
  serveDetails(server, () => ({
    ...detail,
    eligibility: {
      ...eligibility,
      canBid: false,
      telegramBound: false,
      ineligibleReason: "参与竞拍需要绑定 Telegram",
    },
  }));

  await renderRoute(detailPath);

  expect(await screen.findByText("参与竞拍需要绑定 Telegram")).toBeDefined();
  expect(screen.getByRole("link", { name: "前往绑定 Telegram" }).getAttribute("href")).toBe(
    "/me/security",
  );
  expect(screen.queryByRole("button", { name: "我要出价" })).toBeNull();
});

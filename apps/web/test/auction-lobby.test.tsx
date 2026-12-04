import type { components } from "@student-union/api-client";
import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { session } from "./fixtures/auction";
import { identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();

it("从进行中第二页切到已结束时重置页码并按地址获取已结算场次", async () => {
  const requests: string[][] = [];
  server.use(
    http.get("*/api/v1/auctions", ({ request }) => {
      const search = new URL(request.url).searchParams;
      requests.push([search.get("tab") ?? "", search.get("page") ?? "", search.get("size") ?? ""]);
      return HttpResponse.json({
        items: [
          search.get("tab") === "ACTIVE"
            ? session
            : { ...session, status: "SETTLED", title: "历史场次" },
        ],
        totalElements: 3,
      } satisfies components["schemas"]["PageResultAuctionCard"]);
    }),
  );
  const router = await renderRoute("/auctions?page=1&size=1");
  expect(await screen.findByText("夏日会员资格")).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "已结束" }));

  expect(await screen.findByText("历史场次")).toBeDefined();
  expect(requests).toEqual([
    ["ACTIVE", "1", "1"],
    ["ENDED", "0", "1"],
  ]);
  expect(router.state.location.search).toMatchObject({ tab: "ENDED", size: 1 });
});

import type { components } from "@student-union/api-client";
import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { bidsApi, detailPath, serveDetails } from "./fixtures/auction";
import { identityServer } from "./fixtures/identity-server";
import { renderRoute } from "./render-route";

const server = identityServer();
it("展开出价历史后使用服务端的金额游标续页并在末页收起加载按钮", async () => {
  const cursors: (string | null)[][] = [];
  serveDetails(server);
  server.use(
    http.get(bidsApi, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const before = params.get("beforeAmount");
      cursors.push([before, params.get("size")]);
      return HttpResponse.json({
        items: [
          { bidAmount: before ? 75 : 90, bidder: { displayName: before ? "溪***" : "海***" } },
        ],
        nextBeforeAmount: before ? null : 88,
      } satisfies components["schemas"]["BidPage"]);
    }),
  );
  await renderRoute(detailPath);
  expect(await screen.findByText("河***")).toBeDefined();
  expect(cursors).toEqual([]);

  fireEvent.click(screen.getByRole("button", { name: "查看全部出价记录" }));
  fireEvent.click(await screen.findByRole("button", { name: "加载更多出价" }));

  expect(await screen.findByText("溪***")).toBeDefined();
  expect(screen.getByText("海***")).toBeDefined();
  expect(cursors).toEqual([
    [null, "20"],
    ["88", "20"],
  ]);
  expect(screen.queryByRole("button", { name: "加载更多出价" })).toBeNull();
});

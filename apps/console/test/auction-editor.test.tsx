import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { auctionId, auctionPath, auctionServer, detail, rules, setField } from "./auction-fixtures";
import { chooseOption } from "./choose-option";
import { renderRoute } from "./render-route";

const server = auctionServer();

it("创建并立即上架时采用界面默认规则与指定的 UTC 时间", async () => {
  let creation: unknown;
  server.use(
    http.post("*/api/v1/admin/auctions", async ({ request }) => {
      creation = await request.json();
      return HttpResponse.json({ auctionId, status: "ACTIVE", version: 0 }, { status: 201 });
    }),
  );
  const router = await renderRoute("/admin/auctions/new");
  await screen.findByLabelText("场次名称");
  setField("场次名称", "夏季资格竞拍");
  await chooseOption("初始状态", "立即上架");
  setField("开始时间（UTC）", "2099-01-01T09:00");
  setField("原定截止时间（UTC）", "2099-01-01T12:00");
  fireEvent.click(screen.getByRole("button", { name: "创建场次" }));

  await waitFor(() => expect(router.state.location.pathname).toBe(auctionPath));
  expect(creation).toMatchObject({
    title: "夏季资格竞拍",
    startsAt: "2099-01-01T09:00:00.000Z",
    scheduledEndsAt: "2099-01-01T12:00:00.000Z",
    initialStatus: "ACTIVE",
    rules,
  });
});
it("上架后尚未开拍且无人出价时可修订，版本冲突后重新核对新版", async () => {
  let version = 8;
  const writes: unknown[] = [];
  server.use(
    http.get(`*/api/v1/admin/auctions/${auctionId}`, () =>
      HttpResponse.json({
        ...detail,
        status: "ACTIVE",
        version,
        title: version === 8 ? detail.title : "他人更新的场次",
      }),
    ),
    http.put("*/api/v1/admin/auctions/:id", async ({ request }) => {
      writes.push(await request.json());
      if (version === 9) return HttpResponse.json({ auctionId, status: "ACTIVE", version: 10 });
      version = 9;
      return HttpResponse.json(
        { code: "CONFLICT", detail: "场次已更新" },
        { status: 409, headers: { "Content-Type": "application/problem+json" } },
      );
    }),
  );
  await renderRoute(auctionPath);
  fireEvent.click(await screen.findByRole("button", { name: "修订场次" }));
  setField("场次名称", "新标题");
  fireEvent.click(screen.getByRole("button", { name: "保存修订" }));
  const reload = await screen.findByRole("button", { name: "重新加载最新版本" });

  expect(writes[0]).toMatchObject({ title: "新标题", expectedVersion: 8, rules });
  expect(screen.getByRole("button", { name: "保存修订" })).toHaveProperty("disabled", true);
  fireEvent.click(reload);
  await screen.findByRole("heading", { name: "他人更新的场次" });
  fireEvent.click(screen.getByRole("button", { name: "修订场次" }));
  setField("场次名称", "核对新版后修订");
  fireEvent.click(screen.getByRole("button", { name: "保存修订" }));
  await waitFor(() =>
    expect(writes[1]).toMatchObject({ title: "核对新版后修订", expectedVersion: 9 }),
  );
});

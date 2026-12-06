import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { chooseOption, expectSelectedOption } from "./choose-option";
import { renderRoute } from "./render-route";
import { account, actorId, enter, targetId, usersServer } from "./users-fixture";

const server = usersServer();

it("按全部会员条件组合筛选时还原 URL 并重置到第一页", async () => {
  const requests: URL[] = [];
  server.use(
    http.get("*/api/v1/admin/users", ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json({
        items: [{ ...account, telegramBound: false }],
        totalElements: 45,
      });
    }),
  );
  const router = await renderRoute("/admin/users?q=123&telegramBound=true&page=1&size=10");
  expect(await screen.findByLabelText("搜索会员")).toHaveProperty("value", "123");
  await expectSelectedOption("Telegram 绑定", "已绑定");
  enter("搜索会员", "reader");
  await chooseOption("账号状态", "活跃");
  await chooseOption("角色", "审核员");
  await chooseOption("Telegram 绑定", "未绑定");
  await screen.findByLabelText("城市筛选");
  await chooseOption("城市筛选", "成都");
  fireEvent.click(screen.getByRole("button", { name: "筛选" }));

  await waitFor(() =>
    expect(Object.fromEntries(requests.at(-1)?.searchParams ?? [])).toEqual({
      q: "reader",
      status: "ACTIVE",
      role: "REVIEWER",
      telegramBound: "false",
      reviewCityCode: "cd",
      page: "0",
      size: "10",
    }),
  );
  expect(router.state.location.search).toMatchObject({
    telegramBound: false,
    page: 0,
    reviewCityCode: "cd",
  });
  expect(screen.getByRole("link", { name: "东桥读者" }).getAttribute("href")).toContain(targetId);
});
it("按邀请双方和生效状态查询时显示可跳转的双方账号与邀请码", async () => {
  const requests: URL[] = [];
  server.use(
    http.get("*/api/v1/admin/referrals", ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json({
        items: [
          {
            id: "relation",
            inviterUserId: actorId,
            inviteeUserId: targetId,
            inviteCodeUsed: "INV-19",
            status: "QUALIFIED",
            createdAt: "2026-03-01T10:00:00Z",
            qualifiedAt: "2026-03-02T10:00:00Z",
          },
        ],
        totalElements: 24,
      });
    }),
  );
  const router = await renderRoute(`/admin/referrals?inviterUserId=${actorId}`);
  expect(await screen.findByLabelText("邀请人 ID")).toHaveProperty("value", actorId);
  enter("受邀人 ID", targetId);
  await chooseOption("邀请状态", "已生效");
  fireEvent.click(screen.getByRole("button", { name: "筛选" }));
  await waitFor(() => expect(requests.at(-1)?.searchParams.get("inviteeUserId")).toBe(targetId));
  fireEvent.click(screen.getByRole("button", { name: "下一页" }));

  await waitFor(() =>
    expect(router.state.location.search).toMatchObject({
      inviterUserId: actorId,
      inviteeUserId: targetId,
      status: "QUALIFIED",
      page: 1,
    }),
  );
  await waitFor(() => expect(requests.at(-1)?.searchParams.get("page")).toBe("1"));
  expect(await screen.findByText("INV-19")).toBeDefined();
  for (const id of [actorId, targetId])
    expect((await screen.findByRole("link", { name: id })).getAttribute("href")).toContain(
      `/admin/users/${id}`,
    );
});
it("邀请台账优先展示会员昵称与用户名并支持关键词 q 检索", async () => {
  const requests: URL[] = [];
  server.use(
    http.get("*/api/v1/admin/referrals", ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json({
        items: [
          {
            id: "relation-named",
            inviterUserId: actorId,
            inviterDisplayName: "林知夏",
            inviterUsername: "linzhixia",
            inviteeUserId: targetId,
            inviteeDisplayName: "东桥读者",
            inviteeUsername: "reader",
            inviteCodeUsed: "INV-SUMMER",
            status: "QUALIFIED",
            createdAt: "2026-03-01T10:00:00Z",
            qualifiedAt: "2026-03-02T10:00:00Z",
          },
        ],
        totalElements: 1,
      });
    }),
  );
  const router = await renderRoute("/admin/referrals?page=1");
  expect(
    (await screen.findByRole("link", { name: "林知夏 @linzhixia" })).getAttribute("href"),
  ).toBe(`/admin/users/${actorId}`);
  expect((await screen.findByRole("link", { name: "东桥读者 @reader" })).getAttribute("href")).toBe(
    `/admin/users/${targetId}`,
  );

  enter("关键词", "SUMMER");
  fireEvent.click(screen.getByRole("button", { name: "筛选" }));
  await waitFor(() => expect(requests.at(-1)?.searchParams.get("q")).toBe("SUMMER"));
  expect(router.state.location.search).toMatchObject({ q: "SUMMER", page: 0 });
});

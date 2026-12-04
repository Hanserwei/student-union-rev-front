import { screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { identityServer } from "./fixtures/identity-server";
import { memberAssets, nextBadge, starterBadge } from "./fixtures/incentive-assets";
import { renderRoute } from "./render-route";

const server = identityServer();
it("徽章按服务端等级升序列出，并显示解锁状态与所需信誉", async () => {
  server.use(
    http.get("*/api/v1/me/incentives/summary", () => HttpResponse.json(memberAssets)),
    http.get("*/api/v1/me/incentives/badges", () => HttpResponse.json([nextBadge, starterBadge])),
  );

  await renderRoute("/me/badges");

  const list = within(await screen.findByRole("list", { name: "全部徽章" }));
  expect(list.getAllByRole("heading").map((node) => node.textContent)).toEqual(["初识", "贡献者"]);
  for (const label of ["已解锁", "未解锁", "所需信誉 23 · 还需 11"])
    expect(list.getByText(label)).toBeDefined();
  expect(await screen.findByText("已解锁 1 / 2 枚")).toBeDefined();
});

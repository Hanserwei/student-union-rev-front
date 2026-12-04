import type { components } from "@student-union/api-client";
import { screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { setCityCode } from "../src/lib/city";
import { detailPath, detailServer, legacyPath, listing } from "./fixtures/public-listing";
import { renderRoute } from "./render-route";

const server = detailServer();

it("外城市旧地址解析成功后应以正确城市头打开规范档案", async () => {
  const observedCities: (string | null)[] = [];
  setCityCode("cq");
  server.use(
    http.get(legacyPath, ({ request }) => {
      observedCities.push(request.headers.get("X-City-Code"));
      return HttpResponse.json({
        canonicalDisplayCode: "CD-101",
        cityCode: "cd",
      } satisfies components["schemas"]["LegacyListingResponse"]);
    }),
    http.get(detailPath, ({ request }) => {
      observedCities.push(request.headers.get("X-City-Code"));
      return HttpResponse.json(listing);
    }),
  );

  const router = await renderRoute("/listings/legacy/cd/101");

  await screen.findByRole("heading", { name: "江岸" });
  expect(router.state.location.href).toBe("/listings/CD-101");
  expect(observedCities).toEqual(["cq", "cd"]);
});

it("已下架的旧档案链接返回 404 时可从空态返回车库", async () => {
  server.use(
    http.get(legacyPath, () =>
      HttpResponse.json(
        { code: "NOT_FOUND" },
        { status: 404, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );

  await renderRoute("/listings/legacy/cd/101");

  expect(await screen.findByText("内容不存在或已下架")).toBeDefined();
  expect(screen.getByRole("link", { name: "返回车库" }).getAttribute("href")).toBe("/");
});

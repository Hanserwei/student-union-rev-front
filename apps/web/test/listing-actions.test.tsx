import { screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { detailPath, detailServer, listing } from "./fixtures/public-listing";
import { renderRoute } from "./render-route";

const server = detailServer();

it("档案有可用渠道时，吸底按钮指向联系方式，报告区保留写报告入口", async () => {
  await renderRoute("/listings/CD-101");

  const bar = within(await screen.findByRole("complementary", { name: "档案操作" }));
  const button = bar.getByRole("button", { name: "查看联系方式" });
  const contacts = screen.getByRole("heading", { name: "公开联系渠道" });
  const reports = within(screen.getByRole("region", { name: "公开核验报告" }));

  expect(button.getAttribute("aria-controls")).toBe(contacts.id);
  expect(reports.getByRole("link", { name: "写体验报告" }).getAttribute("href")).toBe(
    "/listings/CD-101/report/new",
  );
});

it("仅有停用或无法安全打开的渠道时，吸底栏直接提供唯一的写报告链接", async () => {
  server.use(
    http.get(detailPath, () =>
      HttpResponse.json({
        ...listing,
        contacts: [
          { available: false, displayLabel: "邮箱", sortOrder: 0 },
          {
            available: true,
            displayLabel: "站点",
            externalUrl: "http://example.org",
            sortOrder: 1,
          },
          { available: true, displayLabel: " ", sortOrder: 2 },
        ],
      }),
    ),
  );

  await renderRoute("/listings/CD-101");

  const bar = await screen.findByRole("complementary", { name: "档案操作" });
  const link = screen.getByRole("link", { name: "写体验报告" });
  expect(bar.contains(link)).toBe(true);
  expect(link.getAttribute("href")).toBe("/listings/CD-101/report/new");
  expect(screen.queryByRole("button", { name: "查看联系方式" })).toBeNull();
});

it("没有起步价时，吸底栏显示面议并保留当前营业状态", async () => {
  await renderRoute("/listings/CD-101");

  const bar = within(await screen.findByRole("complementary", { name: "档案操作" }));
  expect(bar.getByText("面议")).toBeDefined();
  expect(bar.getByText("营业中")).toBeDefined();
});

import type { components } from "@student-union/api-client";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CsvExportButton } from "../src/lib/csv-export-button";
import { exportAdminCsv, parseContentDispositionFilename } from "../src/lib/export-csv";
import { operationsServer } from "./operations-server";
import { mediaHandlers } from "./ops-fixtures";
import { renderRoute } from "./render-route";

const server = operationsServer();

afterEach(() => {
  vi.restoreAllMocks();
});

function stubBlobDownload() {
  const createObjectURL = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:console-csv");
  const revokeObjectURL = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  const clickedDownloads: string[] = [];
  const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    clickedDownloads.push(this.download);
  });
  return { createObjectURL, revokeObjectURL, clickSpy, clickedDownloads };
}

describe("parseContentDispositionFilename", () => {
  it("优先解析 RFC 5987 filename* 并兼容普通 filename", () => {
    expect(
      parseContentDispositionFilename(
        `attachment; filename="fallback.csv"; filename*=UTF-8''%E5%AE%A1%E8%AE%A1-2026.csv`,
      ),
    ).toBe("审计-2026.csv");
    expect(parseContentDispositionFilename(`attachment; filename="admin-users-2026.csv"`)).toBe(
      "admin-users-2026.csv",
    );
    expect(parseContentDispositionFilename(null)).toBeUndefined();
  });
});

describe("exportAdminCsv", () => {
  it("收到 HTTP 200 的普通文本时提示导出失败并保留浏览器下载列表", async () => {
    const { clickSpy } = stubBlobDownload();
    server.use(http.get("*/api/v1/admin/users/export", () => HttpResponse.text("服务维护中")));

    await expect(
      exportAdminCsv({
        path: "/api/v1/admin/users/export",
        fallbackFilename: "users.csv",
      }),
    ).rejects.toThrow("服务器未返回可下载的 CSV 文件");

    expect(clickSpy).not.toHaveBeenCalled();
  });

  it("透传查询参数、解析服务端文件名并在触发下载后立即调用 URL.revokeObjectURL", async () => {
    const { createObjectURL, revokeObjectURL, clickedDownloads } = stubBlobDownload();
    let capturedUrl = "";

    server.use(
      http.get("*/api/v1/admin/users/export", ({ request }) => {
        capturedUrl = request.url;
        return new HttpResponse("\uFEFFuserId,username\n1,alice\n", {
          status: 200,
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="users-2026-12-09.csv"`,
            "Cache-Control": "no-store",
          },
        });
      }),
    );

    const result = await exportAdminCsv({
      path: "/api/v1/admin/users/export",
      query: { q: "alice", status: "ACTIVE", telegramBound: true, role: null },
      fallbackFilename: "fallback-users.csv",
    });

    const parsed = new URL(capturedUrl);
    expect(parsed.searchParams.get("q")).toBe("alice");
    expect(parsed.searchParams.get("status")).toBe("ACTIVE");
    expect(parsed.searchParams.get("telegramBound")).toBe("true");
    expect(parsed.searchParams.has("role")).toBe(false);
    expect(result.filename).toBe("users-2026-12-09.csv");
    expect(clickedDownloads).toEqual(["users-2026-12-09.csv"]);
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:console-csv");
    expect(document.querySelectorAll("a[download]").length).toBe(0);
  });

  it("服务端返回 400 超行上限错误时抛出 ApiProblemError 且不触发下载", async () => {
    const { createObjectURL, revokeObjectURL, clickSpy } = stubBlobDownload();

    server.use(
      http.get("*/api/v1/admin/listings/export", () =>
        HttpResponse.json(
          {
            code: "BUSINESS_ERROR",
            detail: "导出记录超过 10,000 行上限，请缩小筛选范围后重试。",
            traceId: "trace-export-400",
          },
          { status: 400, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    await expect(
      exportAdminCsv({
        path: "/api/v1/admin/listings/export",
        query: { cityCode: "cd" },
        fallbackFilename: "listings.csv",
      }),
    ).rejects.toThrow("导出记录超过 10,000 行上限");

    expect(createObjectURL).not.toHaveBeenCalled();
    expect(clickSpy).not.toHaveBeenCalled();
    expect(revokeObjectURL).not.toHaveBeenCalled();
  });

  it("支持 format=xlsx 快速导出 Excel 并按目标格式补齐回退文件名后缀", async () => {
    const { revokeObjectURL, clickedDownloads } = stubBlobDownload();
    let capturedUrl = "";

    server.use(
      http.get("*/api/v1/admin/users/export", ({ request }) => {
        capturedUrl = request.url;
        return new HttpResponse("PK\x03\x04mock-xlsx", {
          status: 200,
          headers: {
            "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "Cache-Control": "no-store",
          },
        });
      }),
    );

    const result = await exportAdminCsv({
      path: "/api/v1/admin/users/export",
      query: { status: "ACTIVE", format: "xlsx" },
      fallbackFilename: "admin-users-2026-12-10.csv",
    });

    const parsed = new URL(capturedUrl);
    expect(parsed.searchParams.get("format")).toBe("xlsx");
    expect(parsed.searchParams.get("status")).toBe("ACTIVE");
    expect(result.format).toBe("xlsx");
    expect(result.filename).toBe("admin-users-2026-12-10.xlsx");
    expect(clickedDownloads).toEqual(["admin-users-2026-12-10.xlsx"]);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:console-csv");
  });
});

describe("CsvExportButton", () => {
  it("遇到 400 超行上限错误时不触发下载并展示清晰中文提示", async () => {
    const { createObjectURL, clickSpy } = stubBlobDownload();

    server.use(
      http.get("*/api/v1/admin/audit-logs/export", () =>
        HttpResponse.json(
          {
            code: "BUSINESS_ERROR",
            detail: "导出条数超过 10,000 行上限",
          },
          { status: 400, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    render(
      <App>
        <CsvExportButton
          request={{
            path: "/api/v1/admin/audit-logs/export",
            query: { module: "LISTING" },
            fallbackFilename: "audit-logs.csv",
          }}
        />
      </App>,
    );

    fireEvent.click(screen.getByRole("button", { name: "导出 CSV" }));

    expect(await screen.findByText("导出 CSV 失败")).toBeDefined();
    expect(await screen.findByText("导出条数超过 10,000 行上限")).toBeDefined();
    expect(screen.getByText(/请尝试缩小筛选范围/)).toBeDefined();
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(clickSpy).not.toHaveBeenCalled();
  });

  it("遇到 500 服务端错误时不触发下载并附带可复制的 traceId", async () => {
    const { createObjectURL, clickSpy } = stubBlobDownload();

    server.use(
      http.get("*/api/v1/admin/referrals/export", () =>
        HttpResponse.json(
          {
            code: "INTERNAL_ERROR",
            detail: "sensitive stacktrace",
            traceId: "trace-csv-500",
          },
          { status: 500, headers: { "Content-Type": "application/problem+json" } },
        ),
      ),
    );

    render(
      <App>
        <CsvExportButton
          request={{
            path: "/api/v1/admin/referrals/export",
            query: {},
            fallbackFilename: "referrals.csv",
          }}
        />
      </App>,
    );

    fireEvent.click(screen.getByRole("button", { name: "导出 CSV" }));

    expect(await screen.findByText("服务暂时不可用，请稍后重试。")).toBeDefined();
    expect(await screen.findByText("trace-csv-500")).toBeDefined();
    expect(screen.getByRole("button", { name: "复制追踪编号" })).toBeDefined();
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(clickSpy).not.toHaveBeenCalled();
  });

  it("支持通过下拉菜单选择快速导出 Excel (.xlsx) 格式", async () => {
    const { revokeObjectURL, clickedDownloads } = stubBlobDownload();
    let capturedUrl = "";

    server.use(
      http.get("*/api/v1/admin/referrals/export", ({ request }) => {
        capturedUrl = request.url;
        return new HttpResponse("PK\x03\x04mock-xlsx", {
          status: 200,
          headers: {
            "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "Content-Disposition": `attachment; filename="referrals-2026-12-10.xlsx"`,
          },
        });
      }),
    );

    render(
      <App>
        <CsvExportButton
          request={{
            path: "/api/v1/admin/referrals/export",
            query: { status: "QUALIFIED" },
            fallbackFilename: "referrals.csv",
          }}
        />
      </App>,
    );

    fireEvent.click(screen.getByRole("button", { name: "更多导出选项" }));
    fireEvent.click(await screen.findByText("快速导出 Excel (.xlsx)（≤ 10,000 行）"));

    expect(await screen.findByText("已开始下载导出文件")).toBeDefined();
    const parsed = new URL(capturedUrl);
    expect(parsed.searchParams.get("format")).toBe("xlsx");
    expect(parsed.searchParams.get("status")).toBe("QUALIFIED");
    expect(clickedDownloads).toEqual(["referrals-2026-12-10.xlsx"]);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:console-csv");
  });
});

describe("页面导出 CSV 筛选条件透传集成", () => {
  it("操作审计页导出 CSV 时严格透传 URL 筛选条件并提示已开始下载", async () => {
    const { revokeObjectURL, clickedDownloads } = stubBlobDownload();
    let capturedUrl = "";

    server.use(
      http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([])),
      http.get("*/api/v1/admin/audit-logs/facets", () =>
        HttpResponse.json({ modules: ["LISTING"], actions: ["PUBLISH"], targetTypes: ["LISTING"] }),
      ),
      http.get("*/api/v1/admin/audit-logs", () =>
        HttpResponse.json({ items: [], totalElements: 0 }),
      ),
      http.get("*/api/v1/admin/audit-logs/export", ({ request }) => {
        capturedUrl = request.url;
        return new HttpResponse("\uFEFFid,action\n", {
          status: 200,
          headers: { "Content-Type": "text/csv; charset=utf-8" },
        });
      }),
    );

    await renderRoute("/admin/audit-logs?cityCode=cd&module=LISTING&action=PUBLISH");
    fireEvent.click(await screen.findByRole("button", { name: "导出 CSV" }));

    expect(await screen.findByText("已开始下载导出文件")).toBeDefined();
    const parsed = new URL(capturedUrl);
    expect(parsed.searchParams.get("cityCode")).toBe("cd");
    expect(parsed.searchParams.get("module")).toBe("LISTING");
    expect(parsed.searchParams.get("action")).toBe("PUBLISH");
    expect(clickedDownloads[0]).toMatch(/^admin-audit-logs-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:console-csv");
  });

  it("私有凭证运维在 jobs Tab 下不显示导出 CSV 按钮", async () => {
    server.use(...mediaHandlers());

    await renderRoute("/admin/ops/media?tab=jobs");
    await screen.findByText("当前筛选下没有处理任务。");
    expect(screen.queryByRole("button", { name: "导出 CSV" })).toBeNull();
  });

  it("私有凭证访问审计 Tab 导出 CSV 透传筛选条件并释放 Blob URL", async () => {
    const { revokeObjectURL } = stubBlobDownload();
    let capturedUrl = "";

    server.use(...mediaHandlers());
    server.use(
      http.get("*/api/v1/admin/media/audit-logs", () =>
        HttpResponse.json({ items: [], totalElements: 0 }),
      ),
      http.get("*/api/v1/admin/media/audit-logs/export", ({ request }) => {
        capturedUrl = request.url;
        return new HttpResponse("\uFEFFid,action\n", {
          status: 200,
          headers: { "Content-Type": "text/csv; charset=utf-8" },
        });
      }),
    );

    await renderRoute("/admin/ops/media?tab=audit&cityCode=cd&granted=false&action=READ_CONTENT");
    fireEvent.click(await screen.findByRole("button", { name: "导出 CSV" }));

    await waitFor(() => expect(capturedUrl).not.toBe(""));
    const parsed = new URL(capturedUrl);
    expect(parsed.searchParams.get("cityCode")).toBe("cd");
    expect(parsed.searchParams.get("granted")).toBe("false");
    expect(parsed.searchParams.get("action")).toBe("READ_CONTENT");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:console-csv");
  });

  it("发言日榜页导出 CSV 时正确填充 statDate 路径参数与 q 查询参数", async () => {
    const { revokeObjectURL } = stubBlobDownload();
    let capturedUrl = "";

    server.use(
      http.get("*/api/v1/admin/incentives/rankings/:statDate", ({ params }) =>
        HttpResponse.json({
          statDate: String(params.statDate),
          participantCount: 1,
          settled: true,
          rankings: { items: [], totalElements: 0 },
        } satisfies components["schemas"]["AdminRankingDay"]),
      ),
      http.get("*/api/v1/admin/incentives/rankings/:statDate/export", ({ request }) => {
        capturedUrl = request.url;
        return new HttpResponse("\uFEFFrank,username\n", {
          status: 200,
          headers: { "Content-Type": "text/csv; charset=utf-8" },
        });
      }),
    );

    await renderRoute("/admin/incentives/rankings?statDate=2026-07-01&q=alice");
    fireEvent.click(await screen.findByRole("button", { name: "导出 CSV" }));

    await waitFor(() => expect(capturedUrl).not.toBe(""));
    const parsed = new URL(capturedUrl);
    expect(parsed.pathname).toBe("/api/v1/admin/incentives/rankings/2026-07-01/export");
    expect(parsed.searchParams.get("q")).toBe("alice");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:console-csv");
  });

  it.each([
    {
      name: "邀请台账",
      route: "/admin/referrals?status=QUALIFIED&q=bob",
      exportPath: "/api/v1/admin/referrals/export",
      expectedParams: { status: "QUALIFIED", q: "bob" },
    },
    {
      name: "中标资格台账",
      route: "/admin/auctions/qualifications?qualificationCode=VIP_SEAT&q=carol",
      exportPath: "/api/v1/admin/auctions/qualifications/export",
      expectedParams: { qualificationCode: "VIP_SEAT", q: "carol" },
    },
    {
      name: "会员治理",
      route: "/admin/users?status=ACTIVE&role=REVIEWER&telegramBound=true&q=dave",
      exportPath: "/api/v1/admin/users/export",
      expectedParams: { status: "ACTIVE", role: "REVIEWER", telegramBound: "true", q: "dave" },
    },
    {
      name: "车库档案",
      route:
        "/admin/listings?cityCode=cd&publishStatus=PUBLISHED&complianceStatus=VERIFIED&availabilityStatus=OPEN&q=CD-01",
      exportPath: "/api/v1/admin/listings/export",
      expectedParams: {
        cityCode: "cd",
        publishStatus: "PUBLISHED",
        complianceStatus: "VERIFIED",
        availabilityStatus: "OPEN",
        q: "CD-01",
      },
    },
  ])("$name页导出 CSV 时严格复用 URL 筛选参数", async ({ route, exportPath, expectedParams }) => {
    const { revokeObjectURL } = stubBlobDownload();
    let capturedUrl = "";

    server.use(
      http.get("*/api/v1/admin/referrals", () =>
        HttpResponse.json({ items: [], totalElements: 0 }),
      ),
      http.get("*/api/v1/admin/auctions/qualifications", () =>
        HttpResponse.json({ items: [], totalElements: 0 }),
      ),
      http.get("*/api/v1/admin/users/stats", () =>
        HttpResponse.json({
          totalUsers: 0,
          activeUsers: 0,
          suspendedUsers: 0,
          telegramBoundUsers: 0,
          reviewerUsers: 0,
          adminUsers: 0,
        }),
      ),
      http.get("*/api/v1/admin/users", () => HttpResponse.json({ items: [], totalElements: 0 })),
      http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([])),
      http.get("*/api/v1/admin/regions/cities/:cityCode/districts", () => HttpResponse.json([])),
      http.get("*/api/v1/admin/listings/stats", () =>
        HttpResponse.json({
          totalListings: 0,
          publishedListings: 0,
          pendingComplianceListings: 0,
          openAvailabilityListings: 0,
        }),
      ),
      http.get("*/api/v1/admin/listings", () => HttpResponse.json({ items: [], totalElements: 0 })),
      http.get(`*${exportPath}`, ({ request }) => {
        capturedUrl = request.url;
        return new HttpResponse("\uFEFFid\n", {
          status: 200,
          headers: { "Content-Type": "text/csv; charset=utf-8" },
        });
      }),
    );

    await renderRoute(route);
    fireEvent.click(await screen.findByRole("button", { name: "导出 CSV" }));

    await waitFor(() => expect(capturedUrl).not.toBe(""));
    const parsed = new URL(capturedUrl);
    expect(parsed.pathname).toBe(exportPath);
    for (const [key, value] of Object.entries(expectedParams)) {
      expect(parsed.searchParams.get(key)).toBe(value);
    }
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:console-csv");
  });
});

import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { day, incentiveServer } from "./incentive-fixtures";
import { renderRoute } from "./render-route";

const server = incentiveServer();

it("发言日榜支持批量补录 Telegram 发言采样（含解析预览、去重校验与部分失败回执）", async () => {
  let batchBody: unknown;

  server.use(
    http.put("*/api/v1/admin/incentives/speech-samples/batch", async ({ request }) => {
      batchBody = await request.json();
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 1,
        failedCount: 1,
        items: [
          { id: `172391:${day}`, status: "SUCCEEDED" },
          {
            id: "285104:2026-06-01",
            status: "FAILED",
            errorCode: "VALIDATION_FAILED",
            detail: "采样时间早于统计日",
          },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute(`/admin/incentives/rankings?statDate=${day}`);
  fireEvent.click(await screen.findByRole("button", { name: "批量补录采样" }));

  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("默认采样时间（UTC）"), {
    target: { value: "2026-06-02T23:00:00" },
  });

  const textarea = dialog.getByLabelText(/批量采样数据/);
  // 先粘贴包含重复项和格式错误项的文本
  fireEvent.change(textarea, {
    target: {
      value: ["telegramUserId,messageCount", "172391,23", "172391,25", "bad_id,10"].join("\n"),
    },
  });

  expect(dialog.getByText("有效 1 条")).toBeDefined();
  expect(dialog.getByText("重复 1 条")).toBeDefined();
  expect(dialog.getByText("格式错误 1 条")).toBeDefined();
  expect(dialog.getByRole("button", { name: "确认批量补录（1）" })).toHaveProperty(
    "disabled",
    true,
  );

  // 修正为两条合法数据（第二行显式覆盖 statDate 与 sampledAt）
  fireEvent.change(textarea, {
    target: {
      value: ["172391,23", "285104,41,2026-06-01,2026-06-01T22:30:00Z"].join("\n"),
    },
  });

  const submitButton = dialog.getByRole("button", { name: "确认批量补录（2）" });
  expect(submitButton).toHaveProperty("disabled", false);
  fireEvent.click(submitButton);

  await waitFor(() =>
    expect(batchBody).toEqual({
      items: [
        {
          telegramUserId: 172391,
          statDate: day,
          messageCount: 23,
          sampledAt: "2026-06-02T23:00:00.000Z",
        },
        {
          telegramUserId: 285104,
          statDate: "2026-06-01",
          messageCount: 41,
          sampledAt: "2026-06-01T22:30:00.000Z",
        },
      ],
    }),
  );

  const resultDialog = within(await screen.findByRole("dialog"));
  expect(resultDialog.getByText("批量补录发言采样结果")).toBeDefined();
  expect(resultDialog.getByText("采样时间早于统计日")).toBeDefined();
});

it("批量补结历史日榜校验 UTC 今日与 31 天上限，展开日期列表并展示回执后刷新页面", async () => {
  const clock = vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-06-10T08:00:00Z"));
  let settleBody: unknown;
  const rankingReads = vi.fn();

  try {
    server.use(
      http.get("*/api/v1/admin/incentives/rankings/:statDate", ({ params }) => {
        rankingReads(params.statDate);
        return HttpResponse.json({
          statDate: params.statDate,
          participantCount: 1,
          settled: false,
          rankings: { items: [], totalElements: 0 },
        });
      }),
      http.post("*/api/v1/admin/incentives/rankings/batch-settle", async ({ request }) => {
        settleBody = await request.json();
        return HttpResponse.json({
          totalCount: 3,
          succeededCount: 2,
          failedCount: 1,
          items: [
            { id: "2026-06-01", status: "SUCCEEDED" },
            { id: "2026-06-02", status: "SUCCEEDED" },
            {
              id: "2026-06-03",
              status: "FAILED",
              errorCode: "CONFLICT",
              detail: "当日结算锁冲突，请稍后重试",
            },
          ],
        } satisfies components["schemas"]["BatchOperationResult"]);
      }),
    );

    await renderRoute("/admin/incentives/rankings?statDate=2026-06-02");
    fireEvent.click(await screen.findByRole("button", { name: "批量补结历史日榜" }));

    const dialog = within(await screen.findByRole("dialog"));

    // 包含 UTC 今日应被拦截
    fireEvent.change(dialog.getByLabelText("起始日期（UTC）"), {
      target: { value: "2026-06-09" },
    });
    fireEvent.change(dialog.getByLabelText("截止日期（UTC）"), {
      target: { value: "2026-06-10" },
    });
    expect(dialog.getByText(/仅允许补结早于今日 UTC（2026-06-10）/)).toBeDefined();

    // 超过 31 天应被拦截
    fireEvent.change(dialog.getByLabelText("起始日期（UTC）"), {
      target: { value: "2026-05-01" },
    });
    fireEvent.change(dialog.getByLabelText("截止日期（UTC）"), {
      target: { value: "2026-06-05" },
    });
    expect(dialog.getByText(/单次最多补结 31 天/)).toBeDefined();

    // 合法 3 天范围 -> 预览并提交
    fireEvent.change(dialog.getByLabelText("起始日期（UTC）"), {
      target: { value: "2026-06-01" },
    });
    fireEvent.change(dialog.getByLabelText("截止日期（UTC）"), {
      target: { value: "2026-06-03" },
    });

    const preview = within(dialog.getByLabelText("待补结日期预览"));
    expect(preview.getByText("2026-06-01")).toBeDefined();
    expect(preview.getByText("2026-06-02")).toBeDefined();
    expect(preview.getByText("2026-06-03")).toBeDefined();

    const readsBefore = rankingReads.mock.calls.length;
    fireEvent.click(dialog.getByRole("button", { name: "确认批量补结（3 天）" }));

    await waitFor(() =>
      expect(settleBody).toEqual({
        statDates: ["2026-06-01", "2026-06-02", "2026-06-03"],
      }),
    );

    const resultDialog = within(await screen.findByRole("dialog"));
    expect(resultDialog.getByText("批量补结历史日榜结果")).toBeDefined();
    expect(resultDialog.getByText("当日结算锁冲突，请稍后重试")).toBeDefined();

    await waitFor(() => expect(rankingReads.mock.calls.length).toBeGreaterThan(readsBefore));
  } finally {
    clock.mockRestore();
  }
});

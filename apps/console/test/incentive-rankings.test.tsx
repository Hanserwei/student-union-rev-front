import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { conflict, day, incentiveServer } from "./incentive-fixtures";
import { renderRoute } from "./render-route";

const server = incentiveServer();

it.each([
  [false, "补结完成。"],
  [true, "该日已结算，沿用首次结算结果。"],
] as const)(
  "补结回执 alreadySettled=%s 显示对应结果、人数与首次结算时刻",
  async (alreadySettled, message) => {
    server.use(
      http.post("*/api/v1/admin/incentives/rankings/:date/settle", () =>
        HttpResponse.json({
          statDate: day,
          alreadySettled,
          settledCount: 8,
          settledAt: "2026-06-03T00:30:00Z",
        }),
      ),
    );
    await renderRoute(`/admin/incentives/rankings?statDate=${day}`);
    fireEvent.click(await screen.findByRole("button", { name: "手动补结" }));
    fireEvent.click(screen.getByRole("button", { name: "确认补结" }));

    const receipt = await screen.findByRole("status");
    expect(receipt.textContent).toContain(message);
    expect(receipt.textContent).toContain("结算人数 8");
    expect(receipt.textContent).toContain("2026-06-03 00:30:00 UTC");
  },
);

it("服务端认为 UTC 日期尚未结束时显示补结 409 的实际原因", async () => {
  server.use(
    http.post("*/api/v1/admin/incentives/rankings/:date/settle", () =>
      conflict("只能补结已结束的 UTC 自然日"),
    ),
  );
  await renderRoute(`/admin/incentives/rankings?statDate=${day}`);
  fireEvent.click(await screen.findByRole("button", { name: "手动补结" }));
  fireEvent.click(screen.getByRole("button", { name: "确认补结" }));

  expect(await screen.findByText("只能补结已结束的 UTC 自然日")).toBeDefined();
  expect(screen.getByRole("button", { name: "确认补结" })).toHaveProperty("disabled", true);
});

it("采样表单使用 UTC 日期及采样时刻同步累计发言数", async () => {
  const write = vi.fn();
  server.use(
    http.put("*/api/v1/admin/incentives/speech-samples", async ({ request }) => {
      write(await request.json());
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await renderRoute(`/admin/incentives/rankings?statDate=${day}`);
  fireEvent.click(screen.getByRole("button", { name: "补录 Telegram 发言采样" }));
  fireEvent.change(screen.getByLabelText("Telegram 用户 ID"), { target: { value: "172391" } });
  fireEvent.change(screen.getByLabelText("累计发言数"), { target: { value: "23" } });
  fireEvent.change(screen.getByLabelText("采样时间（UTC）"), {
    target: { value: "2026-06-02T23:00" },
  });

  fireEvent.click(screen.getByRole("button", { name: "保存" }));
  await waitFor(() =>
    expect(write).toHaveBeenCalledWith({
      telegramUserId: 172391,
      statDate: day,
      messageCount: 23,
      sampledAt: "2026-06-02T23:00:00.000Z",
    }),
  );
});

it("凌晨进入日榜默认取前一个 UTC 自然日", async () => {
  // 上海已跨入 1 月 2 日，UTC 仍处在 1 月 1 日。
  const clock = vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-01-01T19:00:00Z"));
  try {
    await renderRoute("/admin/incentives/rankings");

    expect(await screen.findByLabelText("统计日期（UTC 自然日）")).toHaveProperty(
      "value",
      "2025-12-31",
    );
  } finally {
    clock.mockRestore();
  }
});

it("展示参榜会员用户名并支持按关键词检索同步到 URL 与日榜请求", async () => {
  const queries: URL[] = [];
  server.use(
    http.get("*/api/v1/admin/incentives/rankings/:statDate", ({ request, params }) => {
      queries.push(new URL(request.url));
      return HttpResponse.json({
        statDate: params.statDate,
        participantCount: 1,
        settled: false,
        rankings: {
          items: [
            {
              userId: "e1630fd2-1609-4bfc-9393-b24f6716d13b",
              username: "alice_tg",
              statDate: String(params.statDate),
              rankPosition: 1,
              messageCount: 8,
              rewardPoints: 20,
            },
          ],
          totalElements: 1,
        },
      });
    }),
  );
  const router = await renderRoute(`/admin/incentives/rankings?statDate=${day}&page=1`);
  const memberLink = await screen.findByRole("link", { name: "alice_tg" });
  expect(memberLink.getAttribute("href")).toBe("/admin/users/e1630fd2-1609-4bfc-9393-b24f6716d13b");

  const searchBox = screen.getByLabelText("会员搜索");
  fireEvent.change(searchBox, { target: { value: "alice" } });
  fireEvent.blur(searchBox);
  await waitFor(() => expect(queries.at(-1)?.searchParams.get("q")).toBe("alice"));
  expect(router.state.location.search).toMatchObject({ statDate: day, q: "alice", page: 0 });
});

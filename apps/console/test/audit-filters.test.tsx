import { formatLocal } from "@student-union/domain";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { auditHandlers, auditRecord } from "./audit-fixture";
import { chooseOption, expectSelectedOption } from "./choose-option";
import { operationsServer } from "./operations-server";
import { renderRoute } from "./render-route";

const server = operationsServer();

it("筛选选项加载失败后可重试，并保留当前已选条件", async () => {
  server.use(...auditHandlers());
  server.use(
    http.get(
      "*/api/v1/admin/audit-logs/facets",
      () =>
        HttpResponse.json(
          { traceId: "trace-facets" },
          {
            status: 503,
            headers: { "Content-Type": "application/problem+json" },
          },
        ),
      { once: true },
    ),
  );
  await renderRoute("/admin/audit-logs?module=identity");

  const notice = await screen.findByRole("region", { name: "审计筛选选项加载失败" });
  expect(within(notice).getByText("trace-facets")).toBeDefined();
  fireEvent.click(within(notice).getByRole("button", { name: "重试" }));

  await waitFor(() =>
    expect(screen.queryByRole("region", { name: "审计筛选选项加载失败" })).toBeNull(),
  );
  await expectSelectedOption("模块", "identity");
  await chooseOption("动作", "LISTING_DELETED");
});

it("从审计深链进入时应还原全部条件和页码，并显式按城市检索", async () => {
  const requests: URL[] = [];
  server.use(...auditHandlers((url) => requests.push(url)));
  const criteria = {
    actorUserId: auditRecord.actorUserId,
    module: auditRecord.module,
    action: auditRecord.action,
    targetType: auditRecord.targetType,
    targetId: auditRecord.targetId,
    cityCode: "cd",
    from: "2026-06-12T00:00:00Z",
    to: "2026-06-13T00:00:00Z",
    page: "1",
    size: "20",
  };

  await renderRoute(`/admin/audit-logs?${new URLSearchParams(criteria)}`);

  await screen.findByText("第 2 / 3 页");
  await screen.findByRole("combobox", { name: "城市筛选" });
  await expectSelectedOption("城市筛选", "成都");
  await expectSelectedOption("模块", criteria.module);
  await expectSelectedOption("动作", criteria.action);
  await expectSelectedOption("目标类型", criteria.targetType);
  for (const [label, value] of [
    ["操作者 ID", criteria.actorUserId],
    ["目标 ID", criteria.targetId],
  ] as const) {
    expect(screen.getByLabelText<HTMLInputElement>(label).value).toBe(value);
  }
  for (const [label, value] of [
    ["开始时间（本地，含）", criteria.from],
    ["结束时间（本地，不含）", criteria.to],
  ] as const) {
    expect(screen.getByLabelText<HTMLInputElement>(label).value).toBe(
      formatLocal(value, undefined, "yyyy-MM-dd'T'HH:mm:ss.SSS"),
    );
  }
  expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual(criteria);
});

it("加载 facets 下拉选项并支持筛选及兼容 URL 中未收录的自定义值", async () => {
  const requests: URL[] = [];
  server.use(...auditHandlers((url) => requests.push(url)));
  const router = await renderRoute("/admin/audit-logs?module=legacy_custom");

  await screen.findByRole("cell", { name: "设备遗失" });
  await expectSelectedOption("模块", "legacy_custom");

  await chooseOption("模块", "catalog");
  await chooseOption("动作", "LISTING_DELETED");
  await chooseOption("目标类型", "LISTING");
  fireEvent.click(screen.getByRole("button", { name: "筛选" }));

  await waitFor(() =>
    expect(router.state.location.search).toMatchObject({
      module: "catalog",
      action: "LISTING_DELETED",
      targetType: "LISTING",
      page: 0,
    }),
  );
  await waitFor(() =>
    expect(Object.fromEntries(requests.at(-1)?.searchParams ?? [])).toMatchObject({
      module: "catalog",
      action: "LISTING_DELETED",
      targetType: "LISTING",
      page: "0",
    }),
  );
});

it("提交本地起止时间应将 UTC 半开区间写回网址并回到首页", async () => {
  const requests: URL[] = [];
  server.use(...auditHandlers((url) => requests.push(url)));
  const router = await renderRoute("/admin/audit-logs?page=1&module=identity&size=20");
  const start = "2026-06-12T06:30:00.123";
  const end = "2026-06-13T06:30:00.456";

  fireEvent.change(await screen.findByLabelText("开始时间（本地，含）"), {
    target: { value: start },
  });
  fireEvent.change(screen.getByLabelText("结束时间（本地，不含）"), { target: { value: end } });
  fireEvent.click(screen.getByRole("button", { name: "筛选" }));

  const range = { from: new Date(start).toISOString(), to: new Date(end).toISOString() };
  await waitFor(() =>
    expect(router.state.location.search).toMatchObject({ ...range, page: 0, module: "identity" }),
  );
  await waitFor(() =>
    expect(Object.fromEntries(requests.at(-1)?.searchParams ?? [])).toMatchObject(range),
  );
});

it("结束时间早于开始时间时应提示纠正并保留原检索条件", async () => {
  const requests: URL[] = [];
  server.use(...auditHandlers((url) => requests.push(url)));
  await renderRoute("/admin/audit-logs?module=identity");
  await screen.findByRole("cell", { name: "设备遗失" });

  fireEvent.change(screen.getByLabelText("开始时间（本地，含）"), {
    target: { value: "2026-06-13T06:30" },
  });
  fireEvent.change(screen.getByLabelText("结束时间（本地，不含）"), {
    target: { value: "2026-06-12T06:30" },
  });
  fireEvent.click(screen.getByRole("button", { name: "筛选" }));

  await screen.findByText("结束时间不能早于开始时间");
  expect(requests).toHaveLength(1);
});

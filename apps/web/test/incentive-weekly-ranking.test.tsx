import { fireEvent, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { rankingServer } from "./fixtures/ranking";
import { renderRoute } from "./render-route";

rankingServer();

it("七日明细以 UTC 日期对应待结算、已结算未上榜和已结算奖励", async () => {
  await renderRoute("/me/ranking");

  const days = within(await screen.findByRole("list", { name: "七日发言明细" })).getAllByRole(
    "listitem",
  );
  expect(days).toHaveLength(7);
  const dayRow = (date: string): HTMLElement => {
    const row = days.find((item) => within(item).queryByText(date));
    if (!row) throw new Error(`缺少 ${date} 明细`);
    return row;
  };
  expect(within(dayRow("12-04")).getByText("待结算")).toBeDefined();
  expect(within(dayRow("12-04")).getByText("暂列第 4 名")).toBeDefined();
  expect(within(dayRow("12-03")).getByText("待结算")).toBeDefined();
  expect(within(dayRow("12-02")).getByText("已结算 · 未上榜")).toBeDefined();
  expect(within(dayRow("12-01")).getByText("第 2 名 · +25 分")).toBeDefined();
  expect(await screen.findByRole("figure", { name: "七日发言趋势图" })).toBeDefined();
});

it("在走势图用方向键切换日期时提示对应发言数、名次和结算状态", async () => {
  await renderRoute("/me/ranking");
  const figure = await screen.findByRole("figure", { name: "七日发言趋势图" });
  const chart = await within(figure).findByRole("application");

  fireEvent.focus(chart);
  fireEvent.keyDown(chart, { key: "ArrowRight" });

  const tooltip = within(await screen.findByRole("tooltip"));
  expect(tooltip.getByText("发言 0 条")).toBeDefined();
  expect(tooltip.getByText("暂无名次")).toBeDefined();
  expect(tooltip.getByText("已结算 · 未上榜")).toBeDefined();
});

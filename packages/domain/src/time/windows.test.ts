import { expect, it } from "vitest";
import { isInTimeWindow, remainingAuctionSeconds } from "./windows";

it.each<[number, boolean]>([
  [999, false],
  [1000, true],
  [1999, true],
  [2000, false],
])("在 %i 毫秒时遵守通知的左闭右开区间", (now, visible) => {
  expect(isInTimeWindow(now, 1000, 2000)).toBe(visible);
});

it("没有结束时间的通知在开始后持续有效", () => {
  expect(isInTimeWindow(1001, 1000, null)).toBe(true);
});

it("校正时钟后仍剩不足一秒时显示一秒", () => {
  expect(remainingAuctionSeconds(5001, 4000, 1000)).toBe(1);
});

it("竞拍延时更新后使用最新有效截止时间", () => {
  expect(remainingAuctionSeconds(70000, 10000)).toBe(60);
});

it("竞拍已结束时倒计时归零", () => {
  expect(remainingAuctionSeconds(5000, 5001)).toBe(0);
});

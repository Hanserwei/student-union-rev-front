import { expect, it } from "vitest";
import { formatLocal, formatUtc } from "./format";

it("跨越本地零点时仍按 UTC 日期展示结算日", () => {
  const shanghaiMidnight = "2026-01-01T00:00:00+08:00";

  expect(formatUtc(shanghaiMidnight, "yyyy-MM-dd")).toBe("2025-12-31");
});

it("UTC 零点进入新的结算日", () => {
  expect(formatUtc("2026-01-01T00:00:00Z", "yyyy-MM-dd")).toBe("2026-01-01");
});

it("夏令时回拨的同一当地时间显示各自的偏移", () => {
  const instants = ["2026-11-01T05:30:00Z", "2026-11-01T06:30:00Z"];

  const labels = instants.map((value) => formatLocal(value, "America/New_York", "HH:mm xxx"));

  expect(labels).toEqual(["01:30 -04:00", "01:30 -05:00"]);
});

it("没有明确时区的字符串不会按运行机器的时区解释", () => {
  expect(() => formatUtc("2026-01-01T00:00:00")).toThrow(RangeError);
});

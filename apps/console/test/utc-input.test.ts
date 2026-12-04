import { expect, it } from "vitest";
import { localInput, utcInput, utcIso } from "../src/lib/utc-input";

it.each([
  "2026",
  "2026-02-30T12:00",
  "0000-01-01T12:00",
  "2026-01-01T12:00Z",
  "2026-01-01T12:00+08:00",
  "2026-01-01T12:00:00.1234",
])("手工输入 %s 时本地与 UTC 表单应阻止提交", (input) => {
  expect(localInput.safeParse(input).success).toBe(false);
  expect(utcInput.safeParse(input).success).toBe(false);
});

it("粘贴闰日毫秒时间应按原精度得到 UTC 提交值", () => {
  const input = "2028-02-29T23:59:00.012";

  expect(utcIso(utcInput.parse(input))).toBe("2028-02-29T23:59:00.012Z");
});

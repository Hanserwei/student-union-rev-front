import { expect, it } from "vitest";
import {
  parseSpeechSampleLines,
  parseTaskProgressLines,
} from "../src/features/incentives/schemas/batch";

const defaults = { statDate: "2026-06-01", sampledAt: "2026-06-01T23:00:00" };
const now = Date.parse("2026-06-02T00:00:00Z");
const userId = "44444444-4444-4444-8444-444444444444";

it.each([",", "\t"])("导入采样时保留空日期列并采用行内采样时间（分隔符 %j）", (separator) => {
  const line = ["172391", "23", "", "2026-06-01T22:00:00Z"].join(separator);

  const result = parseSpeechSampleLines(line, defaults, now);

  expect(result.validItems).toEqual([
    {
      telegramUserId: 172391,
      messageCount: 23,
      statDate: defaults.statDate,
      sampledAt: "2026-06-01T22:00:00.000Z",
    },
  ]);
});

it("累计观测值缺列时拒绝将后续列当作任务进度", () => {
  const result = parseTaskProgressLines(`${userId},,7`);

  expect(result.invalidCount).toBe(1);
  expect(result.validItems).toEqual([]);
});

it("可以导入带双引号的 CSV 表头及数据字段", () => {
  const result = parseTaskProgressLines(`"userId","observedValue"\n"${userId}","7"`);

  expect(result.invalidCount).toBe(0);
  expect(result.validItems).toEqual([{ userId, observedValue: 7 }]);
});

it("批量任务进度接受后台已有的非版本化会员 UUID", () => {
  const existingUser = "50000000-0000-0000-0000-000000000001";
  const result = parseTaskProgressLines(`${existingUser},4`);

  expect(result.validItems).toEqual([{ userId: existingUser, observedValue: 4 }]);
});

import { expect, it } from "vitest";
import { safeRedirect } from "../src/features/identity/schemas/auth-search";

it("站内回跳保留筛选查询与阅读锚点", () => {
  expect(safeRedirect("/search?q=CD-101&page=2#result")).toBe("/search?q=CD-101&page=2#result");
});

it.each([
  "https://example.org/a",
  "//example.org",
  "/\\example.org",
  "/..//example.org",
  "/%2Fexample.org",
  "/\n/example.org",
  "javascript:alert(1)",
  null,
])("不安全的回跳 %j 应回到我的主页", (value) => {
  expect(safeRedirect(value)).toBe("/me");
});

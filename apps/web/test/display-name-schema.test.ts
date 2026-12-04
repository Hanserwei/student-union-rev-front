import { expect, it } from "vitest";
import { displayNameSchema } from "../src/features/identity/schemas/display-name";

it("32 个补充平面字符的昵称按 Unicode 码点计长", () => {
  expect(displayNameSchema.safeParse("🌱".repeat(32)).success).toBe(true);
  expect(displayNameSchema.safeParse("🌱".repeat(33)).success).toBe(false);
});

it("首尾的各类空格可去除，保留中间空格和 emoji 连接符", () => {
  expect(displayNameSchema.parse("\u00A0小 河👩‍🔬\u3000")).toBe("小 河👩‍🔬");
});

it.each(["\n花", "花\u2029草", "花\u2067草", "花\uD800", "\u200C\u200D", "  ", "\u0301"])(
  "昵称含不可接受的控制字符或缺少可见字符时拒绝 %#",
  (value) => {
    expect(displayNameSchema.safeParse(value).success).toBe(false);
  },
);

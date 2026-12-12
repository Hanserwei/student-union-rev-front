import { expect, it } from "vitest";
import {
  listingDefaults,
  listingFormSchema,
  listingPayload,
} from "../src/features/listings/schemas/profile";
import { listingFixture } from "./catalog-fixtures";

it.each([null, 0, 17, 26])("档案年龄为 %s 时应原样回填并保存", (age) => {
  const draft = listingDefaults("cd", { ...listingFixture, age });

  const values = listingFormSchema.parse(draft);

  expect(values.profile.age).toBe(String(age ?? ""));
  expect(listingPayload(values).profile.age).toBe(age);
});

it.each([
  ["-1", "请输入非负整数"],
  ["1.5", "请输入非负整数"],
  ["2147483648", "数值超出范围"],
] as const)("档案年龄为 %s 时应提示%s", (age, message) => {
  const draft = listingDefaults("cd", listingFixture);
  draft.profile.age = age;

  const result = listingFormSchema.safeParse(draft);

  expect(result.error?.issues[0]).toMatchObject({ path: ["profile", "age"], message });
});

it.each(["0", "-1", "1.5"])("身高为 %s 时仍应提示填写正整数", (heightCm) => {
  const draft = listingDefaults("cd", listingFixture);
  draft.profile.heightCm = heightCm;

  const result = listingFormSchema.safeParse(draft);

  expect(result.error?.issues[0]).toMatchObject({
    path: ["profile", "heightCm"],
    message: "请输入正整数",
  });
});

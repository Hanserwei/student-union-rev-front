import { expect, it } from "vitest";
import { validateImportFile } from "../src/features/transfer";

it.each([
  ["speech-samples", "sample.CSV"],
  ["speech-samples", "sample.xlsx"],
  ["catalog-bundle", "manifest.JSON"],
  ["catalog-bundle", "catalog.zip"],
] as const)("%s 的 %s 应允许恰好 512 MB 的文件，拒绝再多一个字节或空文件", (dataset, name) => {
  const limit = 512 * 1024 * 1024;

  expect(validateImportFile({ name, size: limit }, dataset)).toBeUndefined();
  expect(validateImportFile({ name, size: limit + 1 }, dataset)).toContain("512 MB");
  expect(validateImportFile({ name, size: 0 }, dataset)).toContain("不能为空");
});

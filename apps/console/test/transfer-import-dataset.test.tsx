import { fireEvent, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { catalogServer } from "./catalog-fixtures";
import { chooseOption } from "./choose-option";
import { renderImportPanel, selectImportFile, useTransferFiles } from "./transfer-import-fixture";

catalogServer();
useTransferFiles();

function fileInput(): HTMLElement {
  return screen.getByLabelText("导入文件", { selector: "input" });
}

it("切换导入数据集时同步变更说明、参数和文件校验，清空上次的附件与错误", async () => {
  renderImportPanel();
  expect(fileInput().getAttribute("accept")).toBe(".xlsx,.csv");
  expect(screen.getByText(/telegramUserId、statDate/)).toBeDefined();
  expect(screen.getByRole("combobox", { name: "批量写入策略" })).toBeDefined();
  expect(screen.queryByRole("button", { name: "下载标准模板" })).toBeNull();
  await selectImportFile("wrong.zip");
  expect(await screen.findByText("导入文件仅支持 .xlsx 或 .csv 格式。")).toBeDefined();

  await chooseOption("导入数据集", "车库档案资料包 (catalog-bundle)");

  expect(fileInput().getAttribute("accept")).toBe(".zip,.json");
  expect(screen.queryByText(/已选文件|导入文件仅支持|telegramUserId/)).toBeNull();
  expect(screen.getByText(/迁移 CLI 预传媒体/)).toBeDefined();
  expect(screen.getByText(/草稿 \+ 待核验.*Telegram/)).toBeDefined();
  expect(screen.queryByRole("combobox", { name: "批量写入策略" })).toBeNull();
  expect(screen.getByRole("combobox", { name: "媒体入库策略" })).toBeDefined();
  expect(screen.getByRole("switch", { name: /自动创建缺失/, checked: true })).toBeDefined();
  expect(screen.getByRole("switch", { name: /仅预检/, checked: true })).toBeDefined();
  await selectImportFile("wrong.csv");
  expect(await screen.findByText("车库资料包仅支持 .zip 或 .json 格式。")).toBeDefined();
  expect(screen.getByRole("button", { name: "发起导入预检" })).toHaveProperty("disabled", true);

  await chooseOption("导入数据集", "Telegram 发言采样 (speech-samples)");
  expect(fileInput().getAttribute("accept")).toBe(".xlsx,.csv");
  expect(screen.queryByRole("switch", { name: /仅预检/ })).toBeNull();
  expect(screen.queryByRole("combobox", { name: "媒体入库策略" })).toBeNull();
  expect(screen.queryByText(/迁移 CLI/)).toBeNull();
  await selectImportFile("sample.csv");
  expect(screen.getByRole("button", { name: "发起异步导入" })).toHaveProperty("disabled", false);
});

it("资料包的下载标准模板按钮通过同源原生链接下载 manifest.json", () => {
  const downloads: string[][] = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloads.push([this.href, this.download]);
  });
  renderImportPanel(40, "catalog-bundle");

  fireEvent.click(screen.getByRole("button", { name: "下载标准模板" }));

  expect(downloads).toEqual([
    [`${location.origin}/api/v1/admin/data-transfer/templates/catalog-bundle`, "manifest.json"],
  ]);
  expect(document.querySelectorAll("a[download]")).toHaveLength(0);
});

it("重新选择附件时只保留最新文件，移除后禁止空提交", async () => {
  renderImportPanel(40, "catalog-bundle");
  await selectImportFile("archive.zip");
  await selectImportFile("manifest.json");
  expect(screen.queryByText(/已选文件：archive.zip/)).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "移除文件" }));

  expect(screen.queryByText(/已选文件：manifest.json/)).toBeNull();
  expect(screen.getByRole("button", { name: "发起导入预检" })).toHaveProperty("disabled", true);
});

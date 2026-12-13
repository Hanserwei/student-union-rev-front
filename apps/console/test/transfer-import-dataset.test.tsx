import { fireEvent, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { catalogServer } from "./catalog-fixtures";
import { chooseOption } from "./choose-option";
import {
  renderImportPanel,
  selectImportFile,
  selectImportFiles,
  useTransferFiles,
} from "./transfer-import-fixture";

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

it("分次选择按文件名、大小和修改时间去重，支持分别移除与清空全部", async () => {
  renderImportPanel(40, "catalog-bundle");
  expect(fileInput()).toHaveProperty("multiple", true);
  await selectImportFiles([new File(["a"], "archive.zip", { lastModified: 1 })]);
  await selectImportFiles([
    new File(["a"], "archive.zip", { lastModified: 1 }),
    new File(["b"], "archive.zip", { lastModified: 2 }),
    new File(["ab"], "archive.zip", { lastModified: 1 }),
    new File(["{}"], "manifest.json"),
  ]);

  const list = within(screen.getByRole("list", { name: "已选文件" }));
  expect(list.getAllByRole("listitem")).toHaveLength(4);
  fireEvent.click(list.getByRole("button", { name: "移除文件 manifest.json" }));
  expect(list.queryByText("manifest.json")).toBeNull();
  expect(list.getAllByText("archive.zip")).toHaveLength(3);

  fireEvent.click(screen.getByRole("button", { name: "清空全部" }));
  expect(screen.queryByRole("list", { name: "已选文件" })).toBeNull();
  expect(screen.getByRole("button", { name: "发起导入预检" })).toHaveProperty("disabled", true);
});

it("一次选择超过 50 个分包时仅保留自然序前 50 个并说明未添加数量", async () => {
  renderImportPanel(40, "catalog-bundle");

  await selectImportFiles(
    Array.from({ length: 51 }, (_, i) => new File(["zip"], `part-${51 - i}.zip`)),
  );

  expect(await screen.findByText(/1 个文件未添加/)).toBeDefined();
  const list = within(screen.getByRole("list", { name: "已选文件" }));
  expect(list.getAllByRole("listitem")).toHaveLength(50);
  expect(list.getByText("part-1.zip")).toBeDefined();
  expect(list.queryByText("part-51.zip")).toBeNull();
});

it("拖入混合格式文件时逐行指出问题，移除无效项后可继续预检", async () => {
  renderImportPanel(40, "catalog-bundle");
  await selectImportFile("part-2.zip");

  fireEvent.drop(screen.getByText(/点击选择或拖拽/), {
    dataTransfer: {
      files: [new File(["x"], "part-1.zip"), new File(["x"], "bad.csv"), new File([], "empty.zip")],
    },
  });

  const list = within(await screen.findByRole("list", { name: "已选文件" }));
  expect(await list.findByText("车库资料包仅支持 .zip 或 .json 格式。")).toBeDefined();
  expect(list.getByText("导入文件不能为空，请重新选择。")).toBeDefined();
  const submit = screen.getByRole("button", { name: "发起导入预检" });
  expect(submit).toHaveProperty("disabled", true);
  fireEvent.click(list.getByRole("button", { name: "移除文件 bad.csv" }));
  expect(submit).toHaveProperty("disabled", true);
  fireEvent.click(list.getByRole("button", { name: "移除文件 empty.zip" }));
  expect(submit).toHaveProperty("disabled", false);
  expect(list.getAllByText(/part-\d.zip/).map((node) => node.textContent)).toEqual([
    "part-1.zip",
    "part-2.zip",
  ]);
});

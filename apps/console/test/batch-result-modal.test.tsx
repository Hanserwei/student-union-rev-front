import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "antd";
import { afterEach, expect, it, vi } from "vitest";
import { type BatchOperationResult, BatchResultModal } from "../src/lib/batch";

afterEach(() => {
  cleanup();
});

it("全部成功时不弹出结果 Modal，直接展示成功轻提示并回调关闭", async () => {
  const onClose = vi.fn();
  const allSucceeded: BatchOperationResult = {
    totalCount: 2,
    succeededCount: 2,
    failedCount: 0,
    items: [
      { id: "id-1", status: "SUCCEEDED", version: 4 },
      { id: "id-2", status: "SUCCEEDED", version: 5 },
    ],
  };

  render(
    <App>
      <BatchResultModal
        actionLabel="批量发布公告"
        result={allSucceeded}
        resolveLabel={(id) => id}
        onClose={onClose}
      />
    </App>,
  );

  expect(screen.queryByRole("dialog")).toBeNull();
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  expect(await screen.findByText("已批量发布公告，共成功 2 项")).toBeDefined();
});

it("部分成功时弹出结果明细 Modal，展示统计、业务可读名称、错误码标签与中文原因并支持刷新", async () => {
  const onClose = vi.fn();
  const onRefresh = vi.fn();
  const labels = new Map<string, string>([
    ["uuid-1", "夏季安排公告"],
    ["uuid-2", "秋季维护公告"],
    ["uuid-3", "已下架旧公告"],
  ]);
  const partial: BatchOperationResult = {
    totalCount: 3,
    succeededCount: 1,
    failedCount: 2,
    items: [
      { id: "uuid-1", status: "SUCCEEDED", version: 4 },
      {
        id: "uuid-2",
        status: "FAILED",
        errorCode: "CONFLICT",
        detail: "公告已被其他编辑修改，请刷新版本",
      },
      {
        id: "uuid-3",
        status: "FAILED",
        errorCode: "RESOURCE_NOT_FOUND",
        detail: "该公告已被删除",
      },
    ],
  };

  render(
    <App>
      <BatchResultModal
        actionLabel="批量发布公告"
        result={partial}
        resolveLabel={(id) => labels.get(id) ?? id}
        onClose={onClose}
        onRefresh={onRefresh}
      />
    </App>,
  );

  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByText("批量发布公告结果")).toBeDefined();
  expect(dialog.getByText(/部分操作成功：成功 1 项，失败 2 项/)).toBeDefined();
  // 应展示映射后的业务可读名称而非裸 UUID。
  expect(dialog.getByText("秋季维护公告")).toBeDefined();
  expect(dialog.getByText("已下架旧公告")).toBeDefined();
  expect(dialog.queryByText("uuid-2")).toBeNull();
  expect(dialog.getByText("冲突")).toBeDefined();
  expect(dialog.getByText("不存在")).toBeDefined();
  expect(dialog.getByText("公告已被其他编辑修改，请刷新版本")).toBeDefined();
  expect(dialog.getByText("该公告已被删除")).toBeDefined();

  fireEvent.click(dialog.getByRole("button", { name: "关闭并刷新列表" }));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(onRefresh).toHaveBeenCalledTimes(1);
});

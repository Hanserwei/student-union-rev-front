import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "antd";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { BatchActionBar, type BatchOperationResult, useTableSelection } from "../src/lib/batch";
import { DataTable } from "../src/lib/data-table";

interface Row {
  id: string;
  name: string;
  locked?: boolean;
}

const sampleRows: Row[] = [
  { id: "row-1", name: "第一条" },
  { id: "row-2", name: "第二条" },
  { id: "row-3", name: "第三条", locked: true },
  { id: "row-4", name: "第四条" },
];

afterEach(() => {
  cleanup();
});

function SelectionHarness({
  maxSelection,
  onRowClick,
  resetKey = "page=0",
  busy = false,
  onRunBatch,
}: {
  maxSelection?: number;
  onRowClick?: (row: Row) => void;
  resetKey?: string;
  busy?: boolean;
  onRunBatch?: (keys: readonly string[]) => void;
}) {
  const [currentResetKey, setCurrentResetKey] = useState(resetKey);
  const selection = useTableSelection({
    rows: sampleRows,
    getRowKey: (row) => row.id,
    resetKey: currentResetKey,
  });

  return (
    <App>
      <button type="button" onClick={() => setCurrentResetKey("page=1")}>
        切换页码
      </button>
      <button
        type="button"
        onClick={() => {
          const partial: BatchOperationResult = {
            totalCount: 2,
            succeededCount: 1,
            failedCount: 1,
            items: [
              { id: "row-1", status: "SUCCEEDED", version: 2 },
              { id: "row-2", status: "FAILED", errorCode: "CONFLICT", detail: "版本已过期" },
            ],
          };
          selection.pruneSucceeded(partial);
        }}
      >
        应用部分失败结果
      </button>
      <BatchActionBar
        selectedCount={selection.selectedCount}
        busy={busy}
        onClear={selection.clear}
        actions={[
          {
            key: "run",
            label: "批量处理",
            primary: true,
            onClick: () => onRunBatch?.(selection.selectedKeys),
          },
        ]}
      />
      <DataTable<Row>
        rows={sampleRows}
        rowKey={(row) => row.id}
        {...(onRowClick ? { onRowClick } : {})}
        onRetry={vi.fn()}
        columns={[{ header: "名称", cell: (row) => row.name }]}
        selection={{
          selectedKeys: selection.selectedKeys,
          onChange: selection.setSelectedKeys,
          getCheckboxProps: (row) => ({ disabled: Boolean(row.locked) }),
          ...(maxSelection !== undefined ? { maxSelection } : {}),
        }}
      />
    </App>
  );
}

it("DataTable 多选应禁用指定行、在点击勾选框时不误触发行点击，并在达到上限后禁用未选行", () => {
  const onRowClick = vi.fn();
  const onRunBatch = vi.fn();
  render(<SelectionHarness maxSelection={2} onRowClick={onRowClick} onRunBatch={onRunBatch} />);

  // 未选中时不展示批量操作栏。
  expect(screen.queryByRole("region", { name: "批量操作栏" })).toBeNull();

  const checkboxes = screen.getAllByRole("checkbox");
  // checkboxes[0] 为表头全选框，1..4 对应四行数据。
  expect(checkboxes[3]).toHaveProperty("disabled", true);

  fireEvent.click(checkboxes[1] as HTMLElement);
  fireEvent.click(checkboxes[2] as HTMLElement);

  expect(onRowClick).not.toHaveBeenCalled();
  expect(screen.getByText("已选 2 项")).toBeDefined();
  // 达到 maxSelection=2 后，其余未选行（第 4 行）应自动禁用。
  expect(checkboxes[4]).toHaveProperty("disabled", true);

  fireEvent.click(screen.getByRole("button", { name: "批量处理" }));
  expect(onRunBatch).toHaveBeenCalledWith(["row-1", "row-2"]);

  // 点击内容文字单元格仍应正常触发 onRowClick。
  fireEvent.click(screen.getByText("第一条"));
  expect(onRowClick).toHaveBeenCalledWith(sampleRows[0]);
});

it("上下文变化时应自动清空选中，pruneSucceeded 应仅保留失败项", () => {
  render(<SelectionHarness />);

  const checkboxes = screen.getAllByRole("checkbox");
  fireEvent.click(checkboxes[1] as HTMLElement);
  fireEvent.click(checkboxes[2] as HTMLElement);
  expect(screen.getByText("已选 2 项")).toBeDefined();

  // 应用部分失败结果后，应移除成功的 row-1，仅保留失败的 row-2。
  fireEvent.click(screen.getByRole("button", { name: "应用部分失败结果" }));
  expect(screen.getByText("已选 1 项")).toBeDefined();
  expect(checkboxes[1]).toHaveProperty("checked", false);
  expect(checkboxes[2]).toHaveProperty("checked", true);

  // 切换页码（resetKey 变化）后应立即清空全部选中。
  fireEvent.click(screen.getByRole("button", { name: "切换页码" }));
  expect(screen.queryByRole("region", { name: "批量操作栏" })).toBeNull();
});

it("BatchActionBar 在 busy 态下应统一禁用操作按钮与清空选择按钮", () => {
  const onClear = vi.fn();
  const onAction = vi.fn();
  render(
    <App>
      <BatchActionBar
        selectedCount={3}
        busy
        onClear={onClear}
        actions={[{ key: "del", label: "批量删除", danger: true, onClick: onAction }]}
      />
    </App>,
  );

  expect(screen.getByText("已选 3 项")).toBeDefined();
  expect(screen.getByRole("button", { name: "清空选择" })).toHaveProperty("disabled", true);
  expect(screen.getByRole("button", { name: "批量删除" })).toHaveProperty("disabled", true);
});

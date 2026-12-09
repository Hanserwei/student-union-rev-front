import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useTableSelection } from "../src/lib/batch";

function renderSelection() {
  return renderHook(
    ({ page, rows }) => useTableSelection({ resetKey: page, rows, getRowKey: (id) => id }),
    { initialProps: { page: "A", rows: ["first", "second"] } },
  );
}

it("翻页后返回原页时需要重新勾选", () => {
  const { result, rerender } = renderSelection();
  act(() => result.current.setSelectedKeys(["first"]));

  rerender({ page: "B", rows: ["third"] });
  rerender({ page: "A", rows: ["first", "second"] });

  expect(result.current.selectedKeys).toEqual([]);
});

it("离开并返回原页后，旧批次的回执保留本次新勾选的同一条记录", () => {
  const { result, rerender } = renderSelection();
  act(() => result.current.setSelectedKeys(["first"]));
  const finishOldBatch = result.current.pruneSucceeded;
  rerender({ page: "B", rows: ["third"] });
  rerender({ page: "A", rows: ["first", "second"] });
  act(() => result.current.setSelectedKeys(["first"]));

  act(() =>
    finishOldBatch({
      totalCount: 1,
      succeededCount: 1,
      failedCount: 0,
      items: [{ id: "first", status: "SUCCEEDED" }],
    }),
  );

  expect(result.current.selectedKeys).toEqual(["first"]);
});

it("记录失去操作资格后再次出现时需要重新勾选", () => {
  const { result, rerender } = renderSelection();
  act(() => result.current.setSelectedKeys(["first", "second"]));

  rerender({ page: "A", rows: ["second"] });
  rerender({ page: "A", rows: ["first", "second"] });

  expect(result.current.selectedKeys).toEqual(["second"]);
});

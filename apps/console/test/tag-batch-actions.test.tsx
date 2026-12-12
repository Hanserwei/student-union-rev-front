import type { components } from "@student-union/api-client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { parseTagBatchLines } from "../src/features/tags/schemas/batch";
import { renderRoute } from "./render-route";
import { group, groupId, tag, tagServer, usedTag } from "./tag-fixtures";

const server = tagServer();

it("批量新增标签解析应校验缺失字段、批次重码与 50 条上限", () => {
  const duplicate = parseTagBatchLines("a,标签一\nA,标签二\nonly-code");
  expect(duplicate.errors).toHaveLength(2);

  const tooMany = Array.from({ length: 51 }, (_, i) => `code-${i},名称${i}`).join("\n");
  const overLimit = parseTagBatchLines(tooMany);
  expect(overLimit.errors.some((e) => e.includes("最多批量新增 50 条"))).toBe(true);

  const valid = parseTagBatchLines("gentle,温柔体贴,沟通耐心\ntall，高挑身材");
  expect(valid.errors).toEqual([]);
  expect(valid.rows).toEqual([
    { lineNumber: 1, code: "gentle", name: "温柔体贴", description: "沟通耐心" },
    { lineNumber: 2, code: "tall", name: "高挑身材", description: "" },
  ]);
});

it("批量新增标签时应原样提交年龄提示，并单独展示编码冲突", async () => {
  let createBody: unknown;
  let reads = 0;

  server.use(
    http.get("*/api/v1/admin/tag-groups", () => {
      reads += 1;
      return HttpResponse.json([{ ...group, tags: [tag] }]);
    }),
    http.post("*/api/v1/admin/tags/batch-create", async ({ request }) => {
      createBody = await request.json();
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 1,
        failedCount: 1,
        items: [
          { id: "guided", status: "SUCCEEDED", version: 0 },
          {
            id: "portrait",
            status: "FAILED",
            errorCode: "CONFLICT",
            detail: "标签编码已被占用",
          },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute(`/admin/tags?groupId=${groupId}`);
  const initialReads = reads;
  fireEvent.click(await screen.findByRole("button", { name: "批量新增" }));

  const createDialog = within(await screen.findByRole("dialog"));
  fireEvent.change(createDialog.getByLabelText(/批量录入/), {
    target: { value: "guided,家庭导览,儿童请由家长陪同\nportrait,肖像摄影" },
  });
  expect(createDialog.getByText("家庭导览")).toBeDefined();
  fireEvent.click(createDialog.getByRole("button", { name: "确认批量新增（2）" }));

  await waitFor(() =>
    expect(createBody).toEqual({
      groupId,
      items: [
        {
          code: "guided",
          name: "家庭导览",
          description: "儿童请由家长陪同",
          enabled: true,
          quickFilter: false,
        },
        {
          code: "portrait",
          name: "肖像摄影",
          description: null,
          enabled: true,
          quickFilter: false,
        },
      ],
    }),
  );

  const resultDialog = within(await screen.findByRole("dialog"));
  expect(resultDialog.getByText("批量新增标签结果")).toBeDefined();
  expect(resultDialog.getByText("肖像摄影（portrait）")).toBeDefined();
  expect(resultDialog.getByText("标签编码已被占用")).toBeDefined();
  await waitFor(() => expect(reads).toBeGreaterThan(initialReads));
});

it("分组详情支持全选标签并批量切换启用状态、快捷筛选以及审计批量删除（展示 409 引用明细）", async () => {
  const statusBodies: unknown[] = [];
  let deleteBody: unknown;

  server.use(
    http.get("*/api/v1/admin/tag-groups", () =>
      HttpResponse.json([{ ...group, tags: [tag, usedTag] }]),
    ),
    http.post("*/api/v1/admin/tags/batch-status", async ({ request }) => {
      statusBodies.push(await request.json());
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 2,
        failedCount: 0,
        items: [
          { id: tag.id, status: "SUCCEEDED", version: 3 },
          { id: usedTag.id, status: "SUCCEEDED", version: 5 },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
    http.post("*/api/v1/admin/tags/batch-delete", async ({ request }) => {
      deleteBody = await request.json();
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 1,
        failedCount: 1,
        items: [
          { id: tag.id, status: "SUCCEEDED", version: 3 },
          {
            id: usedTag.id,
            status: "FAILED",
            errorCode: "CONFLICT",
            detail: "标签仍被 3 个档案与 1 个专区引用",
          },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );

  await renderRoute(`/admin/tags?groupId=${groupId}`);
  const selectAll = await screen.findByRole("checkbox", { name: "全选本组标签" });

  // 批量停用
  fireEvent.click(selectAll);
  expect(screen.getByText("已选 2 项")).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "批量停用" }));
  const disableDialog = within(await screen.findByRole("dialog"));
  fireEvent.click(disableDialog.getByRole("button", { name: "确认批量停用标签" }));

  await waitFor(() =>
    expect(statusBodies[0]).toEqual({
      enabled: false,
      items: [
        { id: tag.id, expectedVersion: 2 },
        { id: usedTag.id, expectedVersion: 4 },
      ],
    }),
  );
  await waitFor(() => expect(screen.queryByRole("region", { name: "批量操作栏" })).toBeNull());

  // 批量开启快捷筛选
  fireEvent.click(screen.getByRole("checkbox", { name: "全选本组标签" }));
  fireEvent.click(screen.getByRole("button", { name: "开启快捷筛选" }));
  const quickDialog = within(await screen.findByRole("dialog"));
  fireEvent.click(quickDialog.getByRole("button", { name: "确认批量开启快捷筛选" }));

  await waitFor(() =>
    expect(statusBodies[1]).toEqual({
      quickFilter: true,
      items: [
        { id: tag.id, expectedVersion: 2 },
        { id: usedTag.id, expectedVersion: 4 },
      ],
    }),
  );
  await waitFor(() => expect(screen.queryByRole("region", { name: "批量操作栏" })).toBeNull());

  // 批量删除（外景返回 409 引用冲突）
  fireEvent.click(screen.getByRole("checkbox", { name: "全选本组标签" }));
  fireEvent.click(screen.getByRole("button", { name: "批量删除" }));
  const reasonDialog = within(await screen.findByRole("dialog"));
  fireEvent.change(reasonDialog.getByLabelText("操作理由"), { target: { value: "清理冗余标签" } });
  fireEvent.click(reasonDialog.getByRole("button", { name: "确认批量删除标签" }));

  await waitFor(() =>
    expect(deleteBody).toEqual({
      reason: "清理冗余标签",
      items: [
        { id: tag.id, expectedVersion: 2 },
        { id: usedTag.id, expectedVersion: 4 },
      ],
    }),
  );

  const resultDialog = within(await screen.findByRole("dialog"));
  expect(resultDialog.getByText("批量删除标签结果")).toBeDefined();
  expect(resultDialog.getByText("外景（outdoor）")).toBeDefined();
  expect(resultDialog.getByText("冲突")).toBeDefined();
  expect(resultDialog.getByText("标签仍被 3 个档案与 1 个专区引用")).toBeDefined();
});

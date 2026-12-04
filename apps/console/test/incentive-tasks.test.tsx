import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { conflict, id, incentiveServer, memberId, task } from "./incentive-fixtures";
import { renderRoute } from "./render-route";

const server = incentiveServer();
it("创建任务遇到重复编码 409 时可保留草稿、更改编码并重新提交", async () => {
  const writes = vi.fn();
  server.use(
    http.post("*/api/v1/admin/incentives/tasks", async ({ request }) => {
      writes(await request.json());
      return writes.mock.calls.length === 1
        ? conflict("记录已存在或版本已变更")
        : HttpResponse.json({ id, version: 0 }, { status: 201 });
    }),
  );
  await renderRoute("/admin/incentives/tasks");
  fireEvent.click(screen.getByRole("button", { name: "新建任务" }));
  const code = screen.getByLabelText("任务编码");
  fireEvent.change(code, { target: { value: task.code } });
  fireEvent.change(screen.getByLabelText("任务名称"), { target: { value: "新任务" } });
  fireEvent.change(screen.getByLabelText("任务说明"), { target: { value: "参与日常任务" } });

  fireEvent.click(screen.getByRole("button", { name: "保存" }));
  expect(await screen.findByText("任务编码已被占用，请修改编码后保存。")).toBeDefined();
  fireEvent.change(code, { target: { value: "WEEKLY" } });
  fireEvent.click(screen.getByRole("button", { name: "保存" }));

  await waitFor(() =>
    expect(writes).toHaveBeenLastCalledWith(
      expect.objectContaining({ code: "WEEKLY", title: "新任务" }),
    ),
  );
});

it("按 UUID 与任务标识提交累计进度并展示确认", async () => {
  const write = vi.fn();
  server.use(
    http.put(
      "*/api/v1/admin/incentives/tasks/:taskId/members/:userId/progress",
      async ({ params, request }) => {
        write({ taskId: params.taskId, userId: params.userId }, await request.json());
        return new HttpResponse(null, { status: 204 });
      },
    ),
  );
  await renderRoute("/admin/incentives/tasks");
  fireEvent.click(await screen.findByRole("button", { name: "同步会员任务进度" }));
  fireEvent.change(screen.getByLabelText("会员 UUID"), { target: { value: memberId } });
  fireEvent.change(screen.getByLabelText("累计观测值"), { target: { value: "11" } });

  fireEvent.click(screen.getByRole("button", { name: "保存" }));
  expect(await screen.findByText("已提交「观测任务」会员累计进度。")).toBeDefined();
  expect(write).toHaveBeenCalledWith({ taskId: id, userId: memberId }, { observed: 11 });
});
it("编辑任务取详情版本而非较旧的列表版本", async () => {
  const write = vi.fn();
  server.use(
    http.get("*/api/v1/admin/incentives/tasks/:id", () =>
      HttpResponse.json({ ...task, version: 8 }),
    ),
    http.put("*/api/v1/admin/incentives/tasks/:id", async ({ request }) => {
      write(await request.json());
      return HttpResponse.json({ id, version: 9 });
    }),
  );
  await renderRoute("/admin/incentives/tasks");
  fireEvent.click(await screen.findByRole("button", { name: "编辑" }));
  fireEvent.change(await screen.findByLabelText("目标值"), { target: { value: "9" } });

  fireEvent.click(screen.getByRole("button", { name: "保存" }));
  await waitFor(() =>
    expect(write).toHaveBeenCalledWith(
      expect.objectContaining({ targetValue: 9, expectedVersion: 8 }),
    ),
  );
});

it("确认停用任务时携带列表中读取的版本", async () => {
  const write = vi.fn();
  server.use(
    http.patch("*/api/v1/admin/incentives/tasks/:id/status", async ({ request }) => {
      write(await request.json());
      return HttpResponse.json({ id, version: 6 });
    }),
  );
  await renderRoute("/admin/incentives/tasks");
  fireEvent.click(await screen.findByRole("button", { name: "停用" }));
  fireEvent.click(screen.getByRole("button", { name: "确认停用" }));

  await waitFor(() => expect(write).toHaveBeenCalledWith({ enabled: false, expectedVersion: 5 }));
});

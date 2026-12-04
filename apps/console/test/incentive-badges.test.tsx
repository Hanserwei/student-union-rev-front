import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { conflict, incentiveServer, ladder } from "./incentive-fixtures";
import { renderRoute } from "./render-route";

const server = incentiveServer();
it("相邻等级门槛相等时阻止保存，改为严格递增后携带原版本提交", async () => {
  const write = vi.fn();
  server.use(
    http.put("*/api/v1/admin/incentives/badges/:code", async ({ params, request }) => {
      write(params.code, await request.json());
      return HttpResponse.json({ id: "T2", version: 7 });
    }),
  );
  await renderRoute("/admin/incentives/badges");
  const second = await screen.findByRole("row", { name: /第 2 级/ });
  fireEvent.click(within(second).getByRole("button", { name: "编辑徽章" }));
  const threshold = screen.getByLabelText("信誉门槛");
  fireEvent.change(threshold, { target: { value: "40" } });

  fireEvent.click(screen.getByRole("button", { name: "保存" }));
  await waitFor(() => expect(threshold.getAttribute("aria-invalid")).toBe("true"));
  expect(write).not.toHaveBeenCalled();
  fireEvent.change(threshold, { target: { value: "30" } });
  fireEvent.click(screen.getByRole("button", { name: "保存" }));

  await waitFor(() =>
    expect(write).toHaveBeenCalledWith(
      "T2",
      expect.objectContaining({ expectedVersion: 6, requiredReputation: 30 }),
    ),
  );
});

it("徽章修订遇到冲突时重新读取阶梯并使用新版门槛和版本", async () => {
  const write = vi.fn();
  let version = 6;
  server.use(
    http.get("*/api/v1/admin/incentives/badges", () =>
      HttpResponse.json(
        ladder.map((row) =>
          row.tierLevel === 2
            ? { ...row, version, requiredReputation: version === 6 ? 20 : 24 }
            : row,
        ),
      ),
    ),
    http.put("*/api/v1/admin/incentives/badges/:code", async ({ request }) => {
      write(await request.json());
      version = 7;
      return conflict("徽章已被其他管理员更新");
    }),
  );
  await renderRoute("/admin/incentives/badges");
  const edit = () =>
    within(screen.getByRole("row", { name: /第 2 级/ })).getByRole("button", { name: "编辑徽章" });
  await screen.findByRole("row", { name: /第 2 级/ });
  fireEvent.click(edit());
  fireEvent.click(screen.getByRole("button", { name: "保存" }));

  const reload = await screen.findByRole("button", { name: "重新加载最新版本" });
  expect(screen.getByRole("button", { name: "保存" })).toHaveProperty("disabled", true);
  fireEvent.click(reload);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  fireEvent.click(edit());

  expect(screen.getByLabelText("信誉门槛")).toHaveProperty("value", "24");
  fireEvent.click(screen.getByRole("button", { name: "保存" }));
  await waitFor(() =>
    expect(write).toHaveBeenLastCalledWith(expect.objectContaining({ expectedVersion: 7 })),
  );
});

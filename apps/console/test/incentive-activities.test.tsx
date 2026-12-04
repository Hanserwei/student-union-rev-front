import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { activity, conflict, incentiveServer } from "./incentive-fixtures";
import { renderRoute } from "./render-route";

const server = incentiveServer();
it.each([
  ["发布", "publish"],
  ["归档", "archive"],
] as const)("%s活动出现 409 时须重新读取版本才可再次操作", async (label, action) => {
  const writes = vi.fn();
  let version = 4;
  server.use(
    http.get("*/api/v1/admin/incentives/activities", () =>
      HttpResponse.json({ items: [{ ...activity, version }], totalElements: 1 }),
    ),
    http.post(`*/api/v1/admin/incentives/activities/:id/${action}`, async ({ request }) => {
      writes(await request.json());
      if (version === 4) {
        version = 5;
        return conflict("配置已由其他人员更新");
      }
      return HttpResponse.json({ id: activity.id, version: 6 });
    }),
  );

  await renderRoute("/admin/incentives/activities");
  fireEvent.click(await screen.findByRole("button", { name: label }));
  fireEvent.click(screen.getByRole("button", { name: `确认${label}` }));
  const refresh = await screen.findByRole("button", { name: "重新加载最新版本" });
  expect(screen.getByRole("button", { name: `确认${label}` })).toHaveProperty("disabled", true);
  fireEvent.click(refresh);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  fireEvent.click(screen.getByRole("button", { name: label }));
  fireEvent.click(screen.getByRole("button", { name: `确认${label}` }));

  await waitFor(() =>
    expect(writes.mock.calls).toEqual([[{ expectedVersion: 4 }], [{ expectedVersion: 5 }]]),
  );
});

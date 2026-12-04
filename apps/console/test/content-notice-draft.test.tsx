import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { contentServer, notice } from "./content-fixtures";
import { renderRoute } from "./render-route";

const server = contentServer();
it("结束等于开始时阻止保存，留空后按持续生效提交通知", async () => {
  const save = vi.fn();
  server.use(
    http.get("*/api/v1/admin/content/notices/:id", () => HttpResponse.json(notice)),
    http.put("*/api/v1/admin/content/notices/:id", async ({ request }) => {
      save(await request.json());
      return HttpResponse.json({ id: notice.id, version: 3 });
    }),
  );
  await renderRoute(`/admin/content/notices/${notice.id}`);
  const end = await screen.findByLabelText("结束时间（UTC，不含）");
  fireEvent.change(end, { target: { value: "2026-03-01T00:00" } });
  fireEvent.click(screen.getByRole("button", { name: "保存通知条" }));
  expect(await screen.findByText("结束时间必须晚于开始时间")).toBeDefined();
  expect(save).not.toHaveBeenCalled();
  fireEvent.change(end, { target: { value: "" } });
  fireEvent.click(screen.getByRole("button", { name: "保存通知条" }));
  await waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        startsAt: "2026-03-01T00:00:00.000Z",
        endsAt: null,
        expectedVersion: 2,
      }),
    ),
  );
});
it("新增外链在非 HTTPS 时显示字段提示，修正后保存名称与地址", async () => {
  const save = vi.fn();
  server.use(
    http.get("*/api/v1/admin/content/notices/:id", () => HttpResponse.json(notice)),
    http.put("*/api/v1/admin/content/notices/:id", async ({ request }) => {
      save(await request.json());
      return HttpResponse.json({ id: notice.id, version: 3 });
    }),
  );
  await renderRoute(`/admin/content/notices/${notice.id}`);
  fireEvent.click(await screen.findByRole("button", { name: "添加外链" }));
  fireEvent.change(screen.getByLabelText("链接名称 1"), { target: { value: "查看安排" } });
  const url = screen.getByLabelText("HTTPS 链接 1");
  fireEvent.change(url, { target: { value: "http://example.com/info" } });
  fireEvent.click(screen.getByRole("button", { name: "保存通知条" }));
  await waitFor(() => expect(url.getAttribute("aria-invalid")).toBe("true"));
  expect(save).not.toHaveBeenCalled();
  fireEvent.change(url, { target: { value: "https://example.com/info" } });
  fireEvent.click(screen.getByRole("button", { name: "保存通知条" }));
  await waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ links: [{ label: "查看安排", url: "https://example.com/info" }] }),
    ),
  );
});

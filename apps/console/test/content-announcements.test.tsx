import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { announcement, contentServer } from "./content-fixtures";
import { renderRoute } from "./render-route";

const server = contentServer();
it("预约发布将所填 UTC 可见起点连同已读版本提交", async () => {
  const publish = vi.fn();
  server.use(
    http.post("*/api/v1/admin/content/announcements/:id/publish", async ({ request }) => {
      publish(await request.json());
      return HttpResponse.json({ id: announcement.id, version: 4 });
    }),
  );
  await renderRoute("/admin/content/announcements");
  fireEvent.click(await screen.findByRole("button", { name: "发布" }));
  fireEvent.change(screen.getByLabelText("预约发布时间（UTC，可选）"), {
    target: { value: "2027-01-05T03:04:05" },
  });
  fireEvent.click(screen.getByRole("button", { name: "确认发布" }));
  await waitFor(() =>
    expect(publish).toHaveBeenCalledWith({
      cityCode: "cd",
      expectedVersion: 3,
      publishedAt: "2027-01-05T03:04:05.000Z",
    }),
  );
});
it("置顶公告时提交所属城市、顺序及读取版本", async () => {
  const pin = vi.fn();
  server.use(
    http.patch("*/api/v1/admin/content/announcements/:id/pin", async ({ request }) => {
      pin(await request.json());
      return HttpResponse.json({ id: announcement.id, version: 4 });
    }),
  );
  await renderRoute("/admin/content/announcements");
  fireEvent.click(await screen.findByRole("button", { name: "置顶" }));
  fireEvent.change(screen.getByLabelText("置顶顺序"), { target: { value: "9" } });
  fireEvent.click(screen.getByRole("button", { name: "确认置顶" }));
  await waitFor(() =>
    expect(pin).toHaveBeenCalledWith({
      cityCode: "cd",
      expectedVersion: 3,
      pinned: true,
      pinOrder: 9,
    }),
  );
});

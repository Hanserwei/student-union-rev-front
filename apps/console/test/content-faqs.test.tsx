import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { chooseRowAction } from "./choose-option";
import { contentServer, faq } from "./content-fixtures";
import { renderRoute } from "./render-route";

const server = contentServer();
it("全站 FAQ 发布后从刷新列表取得新版本并下架", async () => {
  const publish = vi.fn(),
    withdraw = vi.fn();
  let published = false;
  server.use(
    http.get("*/api/v1/admin/content/faqs", () =>
      HttpResponse.json({
        items: [
          { ...faq, version: published ? 4 : 3, publishStatus: published ? "PUBLISHED" : "DRAFT" },
        ],
        totalElements: 1,
      }),
    ),
    http.post("*/api/v1/admin/content/faqs/:id/publish", async ({ request }) => {
      publish(await request.json());
      published = true;
      return HttpResponse.json({ id: faq.id, version: 4 });
    }),
    http.post("*/api/v1/admin/content/faqs/:id/unpublish", async ({ request }) => {
      withdraw(await request.json());
      return HttpResponse.json({ id: faq.id, version: 5 });
    }),
  );
  await renderRoute("/admin/content/faqs");
  await chooseRowAction("发布");
  expect(screen.queryByLabelText(/预约发布时间/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "确认发布" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await chooseRowAction("下架");
  fireEvent.click(screen.getByRole("button", { name: "确认下架" }));
  await waitFor(() =>
    expect(withdraw).toHaveBeenCalledWith({ cityCode: null, expectedVersion: 4 }),
  );
  expect(publish).toHaveBeenCalledWith({ cityCode: null, expectedVersion: 3 });
});

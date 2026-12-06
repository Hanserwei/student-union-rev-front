import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { announcement, contentServer, id } from "./content-fixtures";
import { renderRoute } from "./render-route";

const server = contentServer();

it("发布后等到新版详情返回才恢复编辑，且只请求一次详情", async () => {
  let published = false;
  let readsAfterPublish = 0;
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.post(`*/api/v1/admin/content/announcements/${id}/publish`, () => {
      published = true;
      return HttpResponse.json({ id, version: 4 });
    }),
    http.get(`*/api/v1/admin/content/announcements/${id}`, async () => {
      if (!published) return HttpResponse.json(announcement);
      readsAfterPublish++;
      await pending;
      return HttpResponse.json({ ...announcement, version: 4, publishStatus: "PUBLISHED" });
    }),
  );
  await renderRoute(`/admin/content/announcements/${id}`);
  fireEvent.click(await screen.findByRole("button", { name: "发布" }));
  fireEvent.click(await screen.findByRole("button", { name: "确认发布" }));

  try {
    await waitFor(() => expect(readsAfterPublish).toBe(1));
    expect(screen.queryByLabelText("标题")).toBeNull();
  } finally {
    release();
  }

  await screen.findByRole("button", { name: "下架" });
  const title = screen.getByLabelText("标题");
  fireEvent.change(title, { target: { value: "发布后新输入的标题" } });
  expect(title).toHaveProperty("value", "发布后新输入的标题");
  expect(readsAfterPublish).toBe(1);
});

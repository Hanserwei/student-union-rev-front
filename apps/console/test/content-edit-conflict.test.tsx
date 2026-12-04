import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { announcement, contentServer } from "./content-fixtures";
import { renderRoute } from "./render-route";

const server = contentServer();
it("公告修订冲突时保留草稿，显式加载新版本后再保存", async () => {
  const writes = vi.fn();
  let version = announcement.version;
  server.use(
    http.get("*/api/v1/admin/content/announcements/:id", () =>
      HttpResponse.json({
        ...announcement,
        version,
        title: version === 3 ? "旧公告" : "其他编辑的标题",
      }),
    ),
    http.put("*/api/v1/admin/content/announcements/:id", async ({ request }) => {
      writes(await request.json());
      if (writes.mock.calls.length === 1) {
        version = 8;
        return HttpResponse.json(
          { code: "CONFLICT" },
          { status: 409, headers: { "Content-Type": "application/problem+json" } },
        );
      }
      return HttpResponse.json({ id: announcement.id, version: 9 });
    }),
  );
  await renderRoute(`/admin/content/announcements/${announcement.id}`);
  fireEvent.change(await screen.findByLabelText("标题"), { target: { value: "本地草稿" } });
  fireEvent.click(screen.getByRole("button", { name: "保存公告" }));
  const reload = await screen.findByRole("button", { name: "重新加载最新版本" });
  expect(screen.getByLabelText("标题")).toHaveProperty("value", "本地草稿");
  expect(screen.getByRole("button", { name: "保存公告" })).toHaveProperty("disabled", true);
  fireEvent.click(reload);
  await waitFor(() =>
    expect(screen.getByLabelText("标题")).toHaveProperty("value", "其他编辑的标题"),
  );
  fireEvent.click(screen.getByRole("button", { name: "保存公告" }));
  await waitFor(() =>
    expect(writes).toHaveBeenLastCalledWith(
      expect.objectContaining({ expectedVersion: 8, title: "其他编辑的标题" }),
    ),
  );
});

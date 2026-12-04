import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { contentServer } from "./content-fixtures";
import { renderRoute } from "./render-route";

const server = contentServer();
it("娱乐文章未选择所属城市时在本地拦截创建并定位城市字段错误", async () => {
  const save = vi.fn();
  server.use(
    http.post("*/api/v1/admin/content/entertainments", () => {
      save();
      return HttpResponse.json({ version: 1 });
    }),
  );
  await renderRoute("/admin/content/entertainments/new");
  fireEvent.click(await screen.findByRole("button", { name: "创建娱乐文章" }));
  expect(await screen.findByText("请选择所属城市")).toBeDefined();
  expect(save).not.toHaveBeenCalled();
});

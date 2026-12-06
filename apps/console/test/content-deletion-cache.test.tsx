import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { chooseRowAction } from "./choose-option";
import { announcement, contentServer, id } from "./content-fixtures";
import { renderRoute } from "./render-route";

const server = contentServer();
const detail = `*/api/v1/admin/content/announcements/${id}`;
const path = `/admin/content/announcements/${id}`;

it("后台读到新版公告后，删除仍提交确认框中旧稿的版本", async () => {
  let updated = false;
  let deletion: unknown;
  server.use(
    http.get(detail, () =>
      HttpResponse.json(
        updated
          ? { ...announcement, title: "其他编辑的新标题", version: 4, publishStatus: "UNPUBLISHED" }
          : announcement,
      ),
    ),
    http.delete(detail, async ({ request }) => {
      deletion = await request.json();
      return HttpResponse.json(
        { code: "CONFLICT" },
        {
          status: 409,
          headers: { "Content-Type": "application/problem+json" },
        },
      );
    }),
  );
  await renderRoute(path);
  await screen.findByLabelText("标题");
  updated = true;
  fireEvent(window, new Event("visibilitychange"));
  await screen.findByText("已下架");

  fireEvent.click(screen.getByRole("button", { name: "删除公告" }));
  const dialog = within(await screen.findByRole("dialog", { name: "删除公告" }));
  expect(dialog.getByText(new RegExp(announcement.title))).toBeDefined();
  fireEvent.change(dialog.getByLabelText("操作理由"), { target: { value: "撤除旧稿" } });
  fireEvent.click(dialog.getByRole("button", { name: "确认删除公告" }));

  await dialog.findByRole("button", { name: "重新加载最新版本" });
  expect(deletion).toEqual({ reason: "撤除旧稿", expectedVersion: announcement.version });
});

it("在列表删除公告后，后退到原编辑地址时不再出现已删稿件", async () => {
  let deleted = false;
  server.use(
    http.get(detail, () =>
      deleted
        ? HttpResponse.json(
            { detail: "公告已删除" },
            { status: 404, headers: { "Content-Type": "application/problem+json" } },
          )
        : HttpResponse.json(announcement),
    ),
    http.get("*/api/v1/admin/content/announcements", () =>
      HttpResponse.json({ items: deleted ? [] : [announcement], totalElements: deleted ? 0 : 1 }),
    ),
    http.delete(detail, () => {
      deleted = true;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const router = await renderRoute(path);
  await screen.findByLabelText("标题");
  fireEvent.click(screen.getByRole("link", { name: "返回列表" }));
  await chooseRowAction("删除", announcement.title);
  fireEvent.change(screen.getByLabelText("操作理由"), { target: { value: "撤除旧稿" } });
  fireEvent.click(screen.getByRole("button", { name: "确认删除公告" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

  await act(() => router.history.back());

  await screen.findByText("公告已删除");
  expect(screen.queryByRole("button", { name: "保存公告" })).toBeNull();
});

it("编辑期间公告被他人删除且详情重取返回 404 时收起缓存的编辑器", async () => {
  await renderRoute(path);
  await screen.findByLabelText("标题");
  server.use(
    http.get(detail, () =>
      HttpResponse.json(
        { detail: "该公告已移除" },
        {
          status: 404,
          headers: { "Content-Type": "application/problem+json" },
        },
      ),
    ),
  );

  fireEvent(window, new Event("visibilitychange"));

  await screen.findByText("该公告已移除");
  expect(screen.queryByLabelText("标题")).toBeNull();
});

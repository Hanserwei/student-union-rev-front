import type { components } from "@student-union/api-client";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { renderRoute } from "./render-route";
import { listingId, reviewServer } from "./review-fixture";

const server = reviewServer();
const secondId = "44444444-4444-4444-8444-444444444444";
const rows = [
  { id: listingId, displayCode: "BJ-1", stageName: "春日", version: 4 },
  { id: secondId, displayCode: "BJ-2", stageName: "夏夜", version: 7 },
] satisfies components["schemas"]["AdminListingRow"][];
const targets = rows.map(({ id, version }) => ({ id, expectedVersion: version }));
const verifyPath = "*/api/v1/review/listings/batch-verify";

async function selectListings(status = "PENDING") {
  const reads = vi.fn();
  const stats = vi.fn();
  server.use(
    http.get("*/api/v1/review/listings", ({ request }) => {
      reads(new URL(request.url).searchParams.get("size"));
      return HttpResponse.json({
        items: rows.map((row) => ({
          ...row,
          complianceStatus: status,
          version: row.version + reads.mock.calls.length - 1,
        })),
        totalElements: 2,
      } satisfies components["schemas"]["PageResultAdminListingRow"]);
    }),
    http.get("*/api/v1/review/listings/stats", () => {
      stats();
      return HttpResponse.json({
        pendingCount: stats.mock.calls.length === 1 ? 12 : 11,
        revokedCount: 0,
        verifiedUnpublishedCount: 0,
      } satisfies components["schemas"]["ListingReviewStats"]);
    }),
  );
  const router = await renderRoute(
    `/review/listings?reviewCity=bj&complianceStatus=${status}&size=100`,
  );
  for (const name of [/BJ-1/, /BJ-2/]) {
    const row = await screen.findByRole("row", { name });
    fireEvent.click(within(row).getByRole("checkbox"));
  }
  return { router, reads, stats };
}

async function openVerification() {
  fireEvent.click(screen.getByRole("button", { name: "批量核验通过" }));
  const dialog = within(await screen.findByRole("dialog"));
  return {
    dialog,
    lawful: dialog.getByRole("checkbox", { name: "确认所选档案内容合法" }),
    authorized: dialog.getByRole("checkbox", { name: "确认所选档案已取得发布授权" }),
    submit: dialog.getByRole("button", { name: "确认批量核验" }),
  };
}

it("每次打开批量核验都须独立勾选两项确认，抽检链接在新标签保留城市", async () => {
  const { reads } = await selectListings();
  const { dialog, lawful, authorized, submit } = await openVerification();

  expect(reads).toHaveBeenCalledWith("100");
  expect(dialog.getByText(/工作城市 bj · 已选 2 条档案/)).toBeDefined();
  expect(dialog.getByText(/不会自动公开/)).toBeDefined();
  const link = dialog.getByRole("link", { name: "BJ-2 · 夏夜" });
  expect(link.getAttribute("target")).toBe("_blank");
  expect(link.getAttribute("href")).toContain(`/review/listings/${secondId}`);
  expect(link.getAttribute("href")).toContain("reviewCity=bj");
  expect(lawful).toHaveProperty("checked", false);
  expect(authorized).toHaveProperty("checked", false);
  expect(submit).toHaveProperty("disabled", true);
  fireEvent.click(lawful);
  expect(submit).toHaveProperty("disabled", true);
  fireEvent.click(authorized);
  expect(submit).toHaveProperty("disabled", false);

  fireEvent.click(dialog.getByRole("button", { name: /取\s*消/ }));
  const reopened = await openVerification();
  expect(reopened.dialog.getAllByRole("checkbox", { checked: false })).toHaveLength(2);
  expect(reopened.submit).toHaveProperty("disabled", true);
});

it("批量核验发送打开时的版本、城市和双确认，部分冲突时只保留失败项并刷新统计", async () => {
  const received = vi.fn();
  server.use(
    http.post(verifyPath, async ({ request }) => {
      received(
        request.headers.get("X-City-Code"),
        request.headers.get("X-XSRF-TOKEN"),
        await request.json(),
      );
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 1,
        failedCount: 1,
        items: [
          { id: listingId, status: "SUCCEEDED", version: 5 },
          { id: secondId, status: "FAILED", errorCode: "CONFLICT", detail: "档案版本已变化" },
        ],
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );
  const { router, reads, stats } = await selectListings();
  const { dialog, lawful, authorized, submit } = await openVerification();
  await act(() =>
    router.options.context.queryClient.invalidateQueries({
      queryKey: ["console", "review", "bj", "listings", "queue"],
    }),
  );

  fireEvent.click(lawful);
  fireEvent.click(authorized);
  fireEvent.change(dialog.getByLabelText("审核备注（可选）"), {
    target: { value: "  逐条核对  " },
  });
  fireEvent.click(submit);

  const result = within(await screen.findByRole("dialog", { name: "批量核验通过结果" }));
  expect(received).toHaveBeenCalledWith("bj", "test", {
    items: targets,
    contentLawful: true,
    publicationAuthorized: true,
    note: "逐条核对",
  });
  expect(result.getByText(/成功 1 项，失败 1 项/)).toBeDefined();
  expect(result.getByRole("row", { name: /BJ-1 · 春日.*成功/ })).toBeDefined();
  expect(result.getByRole("row", { name: /BJ-2 · 夏夜.*冲突.*档案版本已变化/ })).toBeDefined();
  expect(await screen.findByText("11")).toBeDefined();
  expect(stats).toHaveBeenCalledTimes(2);
  expect(reads).toHaveBeenCalledTimes(3);

  fireEvent.click(result.getByRole("button", { name: "关闭并刷新列表" }));
  await waitFor(() => expect(reads).toHaveBeenCalledTimes(4));
  expect(screen.getByText("已选 1 项")).toBeDefined();
  expect(within(screen.getByRole("row", { name: /BJ-2/ })).getByRole("checkbox")).toHaveProperty(
    "checked",
    true,
  );
});

it("整批 409 后禁止再次提交旧版本，刷新后必须重新核对两项确认", async () => {
  server.use(
    http.post(verifyPath, () =>
      HttpResponse.json(
        { code: "CONFLICT", detail: "请核对本批档案" },
        { status: 409, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  const { reads } = await selectListings();
  const { dialog, lawful, authorized, submit } = await openVerification();

  fireEvent.click(lawful);
  fireEvent.click(authorized);
  fireEvent.click(submit);

  expect(await dialog.findByText("请核对本批档案")).toBeDefined();
  expect(submit).toHaveProperty("disabled", true);
  fireEvent.click(dialog.getByRole("button", { name: "重新加载最新版本" }));
  await waitFor(() => expect(reads).toHaveBeenCalledTimes(2));
  expect((await openVerification()).submit).toHaveProperty("disabled", true);
});

it("批量撤销拒绝空白理由，并随版本和工作城市提交统一理由", async () => {
  const received = vi.fn();
  server.use(
    http.post("*/api/v1/review/listings/batch-revoke", async ({ request }) => {
      received(
        request.headers.get("X-City-Code"),
        request.headers.get("X-XSRF-TOKEN"),
        await request.json(),
      );
      return HttpResponse.json({
        totalCount: 2,
        succeededCount: 2,
        failedCount: 0,
        items: rows.map(({ id, version }) => ({ id, version: version + 1, status: "SUCCEEDED" })),
      } satisfies components["schemas"]["BatchOperationResult"]);
    }),
  );
  await selectListings("VERIFIED");
  fireEvent.click(screen.getByRole("button", { name: "批量撤销核验" }));
  const dialog = within(await screen.findByRole("dialog"));
  const submit = dialog.getByRole("button", { name: "确认批量撤销核验" });
  const reason = dialog.getByLabelText("操作理由");

  fireEvent.change(reason, { target: { value: "   " } });
  expect(submit).toHaveProperty("disabled", true);
  fireEvent.change(reason, { target: { value: "  授权已撤回  " } });
  fireEvent.click(submit);

  expect(await screen.findByText("已批量撤销核验，共成功 2 项")).toBeDefined();
  expect(received).toHaveBeenCalledWith("bj", "test", { items: targets, reason: "授权已撤回" });
  expect(screen.queryByRole("region", { name: "批量操作栏" })).toBeNull();
});

it("工作城市授权失效时，批量核验弹窗显示 403 并保留所选档案", async () => {
  server.use(
    http.post(verifyPath, () =>
      HttpResponse.json(
        { code: "FORBIDDEN", instance: "/api/v1/review/listings/batch-verify" },
        { status: 403, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  await selectListings();
  const { dialog, lawful, authorized, submit } = await openVerification();

  fireEvent.click(lawful);
  fireEvent.click(authorized);
  fireEvent.click(submit);

  expect(await dialog.findByText("当前账号没有该城市的审核权限。")).toBeDefined();
  expect(dialog.getAllByRole("link")).toHaveLength(2);
});

it("改变每页条数时，即使新页含有相同档案也会清空选择并关闭核验弹窗", async () => {
  const { router, reads } = await selectListings();
  const { lawful } = await openVerification();
  fireEvent.click(lawful);

  await act(() =>
    router.navigate({ to: "/review/listings", search: { reviewCity: "bj", size: 50 } }),
  );

  await waitFor(() => expect(reads).toHaveBeenCalledWith("50"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByRole("region", { name: "批量操作栏" })).toBeNull();
});

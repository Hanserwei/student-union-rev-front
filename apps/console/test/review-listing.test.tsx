import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it, vi } from "vitest";
import { renderRoute } from "./render-route";
import { confirmCompliance, listing, listingId, reviewServer } from "./review-fixture";

const server = reviewServer();
it("档案核验必须逐项人工勾选三项后才允许提交所读版本", async () => {
  const received = vi.fn();
  server.use(
    http.post("*/api/v1/review/listings/:id/verify", async ({ request }) => {
      received(request.headers.get("X-City-Code"), await request.json());
      return HttpResponse.json({ version: 5 });
    }),
  );
  await renderRoute(`/review/listings/${listingId}`);
  const save = await screen.findByRole("button", { name: "确认档案核验" });
  const confirm = screen.getAllByRole("checkbox");
  expect(confirm).toHaveLength(3);
  expect(confirm.every((box) => box.getAttribute("aria-checked") === "false")).toBe(true);
  for (const box of confirm) {
    expect(save).toHaveProperty("disabled", true);
    fireEvent.click(box);
  }
  fireEvent.click(save);

  await waitFor(() =>
    expect(received).toHaveBeenCalledWith("cd", {
      adultVerified: true,
      contentLawful: true,
      publicationAuthorized: true,
      expectedVersion: 4,
      note: null,
    }),
  );
});

it("过期档案版本应保留冲突提示并在手动刷新后重新要求三项确认", async () => {
  let version = 4;
  const attempts = vi.fn();
  server.use(
    http.get("*/api/v1/review/listings/:id", () => HttpResponse.json({ ...listing, version })),
    http.post("*/api/v1/review/listings/:id/verify", async ({ request }) => {
      attempts(await request.json());
      version = 5;
      return HttpResponse.json(
        { code: "CONFLICT" },
        { status: 409, headers: { "Content-Type": "application/problem+json" } },
      );
    }),
  );
  await renderRoute(`/review/listings/${listingId}`);
  const save = await screen.findByRole("button", { name: "确认档案核验" });

  confirmCompliance();
  fireEvent.click(save);
  expect(await screen.findByText("数据版本已过期，已被他人修改")).toBeDefined();
  expect(save).toHaveProperty("disabled", true);
  fireEvent.click(screen.getByRole("button", { name: "重新加载最新版本" }));

  await waitFor(() => expect(screen.queryByText("数据版本已过期，已被他人修改")).toBeNull());
  expect(
    screen.getAllByRole("checkbox").every((box) => box.getAttribute("aria-checked") === "false"),
  ).toBe(true);
  expect(attempts).toHaveBeenCalledTimes(1);
});

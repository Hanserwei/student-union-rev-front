import { fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { announcement, contentServer } from "./content-fixtures";
import { renderRoute } from "./render-route";

const server = contentServer();
it("后端为多值字段返回索引错误时将提示绑定到对应文本框", async () => {
  server.use(
    http.put("*/api/v1/admin/content/announcements/:id", () =>
      HttpResponse.json(
        {
          code: "VALIDATION_FAILED",
          detail: "请检查话题",
          fieldErrors: [{ field: "topics[1]", message: "话题名称重复" }],
        },
        { status: 400, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  await renderRoute(`/admin/content/announcements/${announcement.id}`);
  const topics = await screen.findByLabelText("话题（每行一个）");
  fireEvent.change(topics, { target: { value: "新学期\n新学期" } });
  fireEvent.click(screen.getByRole("button", { name: "保存公告" }));
  await waitFor(() => expect(topics.getAttribute("aria-invalid")).toBe("true"));
  expect(document.getElementById(topics.getAttribute("aria-describedby") ?? "")?.textContent).toBe(
    "话题名称重复",
  );
});

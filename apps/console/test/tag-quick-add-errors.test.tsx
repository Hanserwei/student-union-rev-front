import { fireEvent, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { renderRoute } from "./render-route";
import { tagServer } from "./tag-fixtures";

const server = tagServer();

it("快捷添加遇到服务端错误时仅展示安全提示与可复制的追踪编号", async () => {
  server.use(
    http.post("*/api/v1/admin/tags", () =>
      HttpResponse.json(
        {
          detail: "内部诊断详情",
          fieldErrors: [{ field: "name", message: "内部诊断字段" }],
          traceId: "trace-tag-create",
        },
        { status: 503, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );

  await renderRoute("/admin/tags");
  fireEvent.click(await screen.findByRole("button", { name: "添加标签" }));
  fireEvent.change(screen.getByRole("textbox", { name: "快速添加标签名称" }), {
    target: { value: "测试标签" },
  });
  fireEvent.click(screen.getByRole("button", { name: "添加" }));

  expect(await screen.findByText("服务暂时不可用，请稍后重试。")).toBeDefined();
  expect(screen.getByText("trace-tag-create")).toBeDefined();
  expect(screen.getByRole("button", { name: "复制追踪编号" })).toBeDefined();
  expect(screen.queryByText(/内部诊断/)).toBeNull();
});

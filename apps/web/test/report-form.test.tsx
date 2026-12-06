import { fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { expect, it } from "vitest";
import { reportsPath } from "./fixtures/public-listing";
import { completeRequiredFields, formServer, options, reportPath } from "./fixtures/report-form";
import { renderRoute } from "./render-route";

const server = formServer();

it("表单应采用字典的成年选项和预设标签，并允许补充自定义项目", async () => {
  await renderRoute(reportPath);

  const age = await screen.findByRole("combobox", { name: "成年年龄区间" });
  fireEvent.click(age);
  const options = await screen.findByRole("listbox");
  expect(within(options).getAllByRole("option")).toHaveLength(2);
  const option = within(options).getByRole("option", { name: "服务端成年组" });
  fireEvent.pointerDown(option, { pointerType: "touch" });
  fireEvent.click(option);
  expect(age.textContent).toContain("服务端成年组");
  fireEvent.click(screen.getByRole("button", { name: "档案身高选项" }));
  expect(screen.getByRole<HTMLInputElement>("textbox", { name: "身高" }).value).toBe(
    "档案身高选项",
  );
  fireEvent.change(screen.getByRole("textbox", { name: "自定义服务项目" }), {
    target: { value: "现场导览" },
  });
  fireEvent.click(screen.getByRole("button", { name: "添加项目" }));
  expect(screen.getByRole("button", { name: "现场导览" }).getAttribute("aria-pressed")).toBe(
    "true",
  );
  expect(screen.getByText(/游客投稿默认匿名发布/)).toBeDefined();
});

it("服务端缺失成年字典时应停止投稿并提供刷新入口", async () => {
  server.use(
    http.get("*/api/v1/public/reports/form-options", () =>
      HttpResponse.json({
        ...options,
        fields: options.fields.filter((field) => field.name !== "ageBracket"),
      }),
    ),
  );

  await renderRoute(reportPath);

  expect(await screen.findByRole("button", { name: "重新获取表单" })).toBeDefined();
  expect(screen.queryByRole("button", { name: "提交报告" })).toBeNull();
});

it("服务端返回字段错误时应在对应字段显示并保留填写内容", async () => {
  server.use(
    http.post(reportsPath, () =>
      HttpResponse.json(
        {
          code: "VALIDATION_FAILED",
          detail: "请检查表单",
          fieldErrors: [{ field: "experienceText", message: "请补充现场细节" }],
        },
        { status: 400, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  await renderRoute(reportPath);
  await completeRequiredFields();

  fireEvent.click(screen.getByRole("button", { name: "提交报告" }));

  const message = await screen.findByText("请补充现场细节");
  const input = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "体验正文" });
  expect(input.getAttribute("aria-describedby")).toBe(message.id);
  expect(input.value).toBe("按预约时间到达现场。");
});

it("服务端提高正文字数下限时应阻止短文提交并标记字段", async () => {
  await renderRoute(reportPath);
  await completeRequiredFields();
  fireEvent.change(screen.getByRole("textbox", { name: "体验正文" }), {
    target: { value: "🌿🌿" },
  });

  fireEvent.click(screen.getByRole("button", { name: "提交报告" }));

  expect(await screen.findByText("至少填写 3 字。")).toBeDefined();
});

it("报告提交遇到服务端异常时隐藏字段诊断并保留已填写的正文", async () => {
  server.use(
    http.post(reportsPath, () =>
      HttpResponse.json(
        {
          fieldErrors: [{ field: "experienceText", message: "内部投稿诊断" }],
          traceId: "report-trace",
        },
        { status: 500, headers: { "Content-Type": "application/problem+json" } },
      ),
    ),
  );
  await renderRoute(reportPath);
  await completeRequiredFields();

  fireEvent.click(screen.getByRole("button", { name: "提交报告" }));

  expect(await screen.findByText(/report-trace/)).toBeDefined();
  expect(screen.queryByText("内部投稿诊断")).toBeNull();
  expect(screen.getByRole("textbox", { name: "体验正文" })).toHaveProperty(
    "value",
    "按预约时间到达现场。",
  );
});

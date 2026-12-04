import type { components } from "@student-union/api-client";
import { fireEvent, screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach } from "vitest";
import { detailServer } from "./public-listing";

export const reportPath = "/listings/CD-101/report/new";
export const options = {
  minExperienceLength: 3,
  maxExperienceLength: 40,
  maxEvidenceCount: 2,
  maxLabelLength: 12,
  maxServiceItems: 2,
  fields: [
    { name: "experienceText", inputType: "textarea", required: true, minLength: 3, maxLength: 40 },
    { name: "ageBracket", inputType: "select", required: true, suggestions: ["服务端成年组"] },
    {
      name: "heightLabel",
      inputType: "text",
      required: false,
      maxLength: 12,
      suggestions: ["档案身高选项"],
    },
    { name: "valueRating", inputType: "rating", required: true, suggestions: ["一般", "满意"] },
    {
      name: "recommendationRating",
      inputType: "rating",
      required: true,
      suggestions: ["保留", "推荐"],
    },
    {
      name: "serviceItems",
      inputType: "text-list",
      required: false,
      maxItems: 2,
      maxLength: 6,
      suggestions: ["到店体验"],
    },
    { name: "anonymous", inputType: "switch", required: false },
    { name: "evidences", inputType: "image-list", required: false, maxItems: 2 },
  ],
} satisfies components["schemas"]["ReportFormOptions"];

export const member = {
  userId: "72ea2747-33db-40f9-ade9-016b23488c11",
  favoriteCount: 0,
} satisfies components["schemas"]["MyAccount"];

export function formServer(): ReturnType<typeof detailServer> {
  const server = detailServer();
  // 此字典与后端默认值不同，以检测 UI 是否真正使用线上配置。
  beforeEach(() => {
    server.use(http.get("*/api/v1/public/reports/form-options", () => HttpResponse.json(options)));
    // biome-ignore lint/suspicious/noDocumentCookie: jsdom 以可读 Cookie 模拟浏览器收到的 CSRF 令牌。
    document.cookie = "XSRF-TOKEN=report-test; Path=/";
  });
  afterEach(() => {
    // biome-ignore lint/suspicious/noDocumentCookie: 隔离每个测试的 Cookie。
    document.cookie = "XSRF-TOKEN=; Max-Age=0; Path=/";
  });
  return server;
}

export async function completeRequiredFields(): Promise<void> {
  fireEvent.change(await screen.findByRole("textbox", { name: "体验正文" }), {
    target: { value: "按预约时间到达现场。" },
  });
  fireEvent.click(screen.getByRole("combobox", { name: "成年年龄区间" }));
  const option = await screen.findByRole("option", { name: "服务端成年组" });
  fireEvent.pointerDown(option, { pointerType: "touch" });
  fireEvent.click(option);
  fireEvent.click(
    within(screen.getByRole("group", { name: "性价比评分" })).getByRole("button", {
      name: "2 分 · 满意",
    }),
  );
  fireEvent.click(
    within(screen.getByRole("group", { name: "推荐度评分" })).getByRole("button", {
      name: "2 分 · 推荐",
    }),
  );
}

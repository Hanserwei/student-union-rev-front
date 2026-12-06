import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { setupWorker } from "msw/browser";
import type { ReactElement } from "react";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { DraftEditor } from "../src/features/content/components/draft-editor";

const faqId = "1d78f70a-428a-40ad-8fb9-ebacae1cbcab";
const worker = setupWorker(http.get("*/api/v1/admin/regions/cities", () => HttpResponse.json([])));

beforeAll(() => worker.start({ quiet: true, onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  worker.resetHandlers();
});
afterAll(() => worker.stop());

function renderEditor(editor: ReactElement): void {
  // biome-ignore lint/suspicious/noDocumentCookie: 模拟已预热 CSRF 的管理端会话。
  document.cookie = "XSRF-TOKEN=faq-test; path=/";
  render(<QueryClientProvider client={new QueryClient()}>{editor}</QueryClientProvider>);
}

it("创建 FAQ 时将留空的分类和关键词提交为空字符串和空数组", async () => {
  const create = vi.fn();
  worker.use(
    http.post("*/api/v1/admin/content/faqs", async ({ request }) => {
      create(await request.json());
      return HttpResponse.json({ id: faqId, version: 0 });
    }),
  );
  renderEditor(<DraftEditor kind="faqs" onSaved={async () => {}} />);

  await page.getByRole("textbox", { name: "问题" }).fill("如何更改资料？");
  await page.getByRole("textbox", { name: "答案" }).fill("在会员中心操作。");
  await page.getByRole("button", { name: "创建FAQ" }).click();

  await expect
    .poll(() => create.mock.calls)
    .toEqual([[expect.objectContaining({ category: "", keywords: [] })]]);
});

it("修订 FAQ 时将空白分类和已清空的关键词连同原版本提交", async () => {
  const revise = vi.fn();
  const detail = {
    question: "如何更改资料？",
    answer: "在会员中心操作。",
    category: "会员",
    keywords: ["资料"],
    sortOrder: 1,
    version: 3,
  };
  worker.use(
    http.put(`*/api/v1/admin/content/faqs/${faqId}`, async ({ request }) => {
      revise(await request.json());
      return HttpResponse.json({ id: faqId, version: detail.version + 1 });
    }),
  );
  const done = async (): Promise<void> => {};
  renderEditor(
    <DraftEditor
      kind="faqs"
      existing={{ id: faqId, detail, onRefresh: done, onStatusChanged: done, onDeleted: done }}
      onSaved={done}
    />,
  );

  await page.getByRole("textbox", { name: "分类（可选）" }).fill("   ");
  await page.getByRole("textbox", { name: "关键词（每行一个）" }).fill("");
  await page.getByRole("button", { name: "保存FAQ" }).click();

  await expect
    .poll(() => revise.mock.calls)
    .toEqual([
      [expect.objectContaining({ category: "", keywords: [], expectedVersion: detail.version })],
    ]);
});

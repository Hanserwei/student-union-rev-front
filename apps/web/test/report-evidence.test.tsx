import { Blob, File } from "node:buffer";
import type { components } from "@student-union/api-client";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { setCityCode } from "../src/lib/city";
import { reportsPath } from "./fixtures/public-listing";
import { completeRequiredFields, formServer, member, reportPath } from "./fixtures/report-form";
import { renderRoute } from "./render-route";

const server = formServer();
const uploadPath = "*/api/v1/public/media/review-evidences";
const claim = { assetId: "661b77e7-87aa-4733-ba49-7d195d043174", claimToken: "test-claim-only" };
const revoke = vi.fn();

beforeEach(async () => {
  // jsdom 的 FormData 与 Node fetch 使用不同的 File 实现；测试使用传输层原生构造器保留二进制与文件名。
  const nativeParts = await new Response("", {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  }).formData();
  vi.stubGlobal("FormData", nativeParts.constructor);
  vi.stubGlobal("File", File);
  vi.stubGlobal("Blob", Blob);
  Object.defineProperties(URL, {
    createObjectURL: { value: () => "blob:http://localhost/test-preview", configurable: true },
    revokeObjectURL: { value: revoke, configurable: true },
  });
});
afterEach(() => {
  revoke.mockClear();
  vi.unstubAllGlobals();
});

it("选择超过 10 MB 的图片时应在本地拦截上传", async () => {
  const received = vi.fn();
  server.use(
    http.post(uploadPath, () => {
      received();
      return HttpResponse.json(claim);
    }),
  );
  await renderRoute(reportPath);

  fireEvent.change(await screen.findByLabelText("添加凭证图片"), {
    target: {
      files: [new File([new Uint8Array(10 * 1024 * 1024 + 1)], "large.png", { type: "image/png" })],
    },
  });

  expect(await screen.findByText(/每张不超过 10 MB。/)).toBeDefined();
  expect(received).not.toHaveBeenCalled();
});

it("会员凭证逐张使用 multipart 上传并随投稿认领，成功后展示回执且释放预览", async () => {
  const received = vi.fn();
  const submitted = vi.fn();
  setCityCode("cd");
  server.use(
    http.get("*/api/v1/me", () => HttpResponse.json(member)),
    http.post(uploadPath, async ({ request }) => {
      const data = await request.formData();
      const part = data.get("file");
      received(
        request.headers.get("Content-Type"),
        request.headers.get("X-XSRF-TOKEN"),
        request.headers.get("X-City-Code"),
        part && typeof part !== "string" ? part.name : undefined,
      );
      return HttpResponse.json({ ...claim, sizeBytes: 3 }, { status: 201 });
    }),
    http.post(reportsPath, async ({ request }) => {
      submitted(await request.json());
      return HttpResponse.json(
        {
          reviewStatus: "PENDING_REVIEW",
          evidenceCount: 1,
          rewardEligible: true,
        } satisfies components["schemas"]["SubmissionReceipt"],
        { status: 201 },
      );
    }),
  );
  await renderRoute(reportPath);
  await completeRequiredFields();

  fireEvent.change(screen.getByLabelText("添加凭证图片"), {
    target: { files: [new File(["png"], "凭证.png", { type: "image/png" })] },
  });
  await screen.findByText("已上传");
  expect(received).toHaveBeenCalledWith(
    expect.stringContaining("multipart/form-data; boundary="),
    "report-test",
    "cd",
    "凭证.png",
  );
  fireEvent.click(screen.getByRole("button", { name: "提交报告" }));

  expect(await screen.findByRole("heading", { name: "报告已提交" })).toBeDefined();
  expect(submitted).toHaveBeenCalledWith(
    expect.objectContaining({ evidences: [claim], anonymous: false }),
  );
  expect(submitted.mock.calls[0]?.[0]).not.toHaveProperty("ageBracket");
  expect(submitted.mock.calls[0]?.[0]).not.toHaveProperty("weightLabel");
  expect(screen.getByText("1 张")).toBeDefined();
  expect(screen.getByRole("link", { name: "查看我的报告" })).toBeDefined();
  expect(revoke).toHaveBeenCalledTimes(1);
});

it("单张失败后应可重试，删除图片会释放预览并移除认领", async () => {
  let attempts = 0;
  server.use(
    http.post(uploadPath, () => {
      if (++attempts === 1) return new HttpResponse(null, { status: 500 });
      return HttpResponse.json({ ...claim, sizeBytes: 3 }, { status: 201 });
    }),
  );
  await renderRoute(reportPath);
  fireEvent.change(await screen.findByLabelText("添加凭证图片"), {
    target: { files: [new File(["abc"], "retry.png", { type: "image/png" })] },
  });
  fireEvent.click(await screen.findByRole("button", { name: "重试凭证 1" }));
  await screen.findByText("已上传");

  fireEvent.click(screen.getByRole("button", { name: "删除凭证 1" }));

  await waitFor(() => expect(screen.queryByText("retry.png")).toBeNull());
  cleanup();
  expect(revoke).toHaveBeenCalledTimes(1);
});

it("多图上传时删除失败项只释放该预览，保留成功项并恢复提交", async () => {
  server.use(
    http.post(uploadPath, async ({ request }) => {
      const file = (await request.formData()).get("file");
      if (file && typeof file !== "string" && file.name === "second.png")
        return HttpResponse.json(
          { traceId: "image-upload-trace" },
          { status: 500, headers: { "Content-Type": "application/problem+json" } },
        );
      return HttpResponse.json(claim, { status: 201 });
    }),
  );
  await renderRoute(reportPath);
  const add = await screen.findByLabelText<HTMLInputElement>("添加凭证图片");
  const files = ["first.png", "second.png"].map(
    (name) => new File(["png"], name, { type: "image/png" }),
  );

  fireEvent.change(add, { target: { files } });
  await screen.findByText("已上传");
  await screen.findByText("image-upload-trace");
  expect(add.disabled).toBe(true);
  expect(screen.getByRole("button", { name: "重试凭证 2" })).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "删除凭证 2" }));

  await waitFor(() => expect(add.disabled).toBe(false));
  expect(screen.queryByText("image-upload-trace")).toBeNull();
  expect(screen.getByText("first.png")).toBeDefined();
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "提交报告" }).disabled).toBe(false);
  expect(revoke).toHaveBeenCalledTimes(1);
});

import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, expect, it, vi } from "vitest";
import { catalogServer } from "./catalog-fixtures";
import { deferred } from "./deferred";
import { bundleUploadPath, makeBundleJob } from "./transfer-fixture";
import { renderImportPanel, selectImportFiles, useTransferFiles } from "./transfer-import-fixture";

const server = catalogServer();
useTransferFiles();
afterEach(() => {
  vi.useRealTimers();
});

function mockUploads(
  reply: (name: string, attempt: number) => Response | Promise<Response>,
): string[] {
  const requests: string[] = [];
  server.use(
    http.post(bundleUploadPath, async ({ request }) => {
      const file = (await request.formData()).get("file");
      const name = file && typeof file !== "string" ? file.name : "";
      requests.push(name);
      return reply(name, requests.filter((entry) => entry === name).length);
    }),
    http.get("*/api/v1/admin/data-transfer/jobs/:id", ({ params }) =>
      HttpResponse.json(makeBundleJob({ id: String(params.id) })),
    ),
  );
  return requests;
}

function accepted(): Response {
  return HttpResponse.json(makeBundleJob({ id: crypto.randomUUID() }), { status: 202 });
}

function full(): Response {
  return HttpResponse.json(
    { code: "SERVICE_UNAVAILABLE", detail: "内部队列信息", traceId: "queue-full" },
    { status: 503, headers: { "Content-Type": "application/problem+json" } },
  );
}

async function startUpload(controlTime = false): Promise<void> {
  renderImportPanel(40, "catalog-bundle");
  await selectImportFiles(["a.zip", "b.zip", "c.zip"].map((name) => new File(["zip"], name)));
  fireEvent.click(screen.getByRole("switch", { name: /仅预检/ }));
  if (controlTime) vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  fireEvent.click(screen.getByRole("button", { name: "发起正式导入" }));
  if (controlTime) await act(() => vi.advanceTimersByTimeAsync(0));
}

it("收到 503 后等待 3 秒再重试当前文件，成功后才继续下一项", async () => {
  const requests = mockUploads((name, attempt) =>
    name === "b.zip" && attempt === 1 ? full() : accepted(),
  );
  await startUpload(true);

  expect(screen.getByText(/服务端排队已满，等待空位中/)).toBeDefined();
  expect(screen.getByText("队列等待")).toBeDefined();
  await act(() => vi.advanceTimersByTimeAsync(2999));
  expect(requests).toEqual(["a.zip", "b.zip"]);
  await act(() => vi.advanceTimersByTimeAsync(1));
  vi.useRealTimers();

  await screen.findByText("导入文件已上传，后台开始处理");
  expect(requests).toEqual(["a.zip", "b.zip", "b.zip", "c.zip"]);
});

it("中止队满等待后保留剩余原件，继续时不重复上传已入队文件", async () => {
  const requests = mockUploads((name, attempt) =>
    name === "b.zip" && attempt === 1 ? full() : accepted(),
  );
  await startUpload();
  await screen.findByText(/服务端排队已满/);

  fireEvent.click(screen.getByRole("button", { name: "中止剩余上传" }));
  await waitFor(() => expect(screen.queryByText("队列等待")).toBeNull());

  const list = within(screen.getByRole("list", { name: "已选文件" }));
  expect(list.getByText("已入队")).toBeDefined();
  expect(list.getAllByText("待上传")).toHaveLength(2);
  expect(requests).toEqual(["a.zip", "b.zip"]);
  fireEvent.click(screen.getByRole("button", { name: "发起正式导入" }));
  await screen.findByText("导入文件已上传，后台开始处理");
  expect(requests).toEqual(["a.zip", "b.zip", "b.zip", "c.zip"]);
});

it("连续 503 达到重试上限后只手动重传失败的分包，并保留其他任务回执", async () => {
  const requests = mockUploads((name, attempt) =>
    name === "b.zip" && attempt <= 4 ? full() : accepted(),
  );
  await startUpload(true);

  for (let retry = 1; retry <= 3; retry++) {
    expect(screen.getByText(new RegExp(`服务端排队已满.*${retry} / 3`))).toBeDefined();
    await act(() => vi.advanceTimersByTimeAsync(3000));
  }

  vi.useRealTimers();
  await screen.findByText("queue-full");
  await screen.findByText(/共 2 个任务/);
  expect(screen.queryByText("内部队列信息")).toBeNull();
  expect(requests).toEqual(["a.zip", "b.zip", "b.zip", "b.zip", "b.zip", "c.zip"]);
  fireEvent.click(screen.getByRole("button", { name: "重试失败项" }));
  await screen.findByText("导入文件已上传，后台开始处理");
  expect(requests.slice(6)).toEqual(["b.zip"]);
  expect(screen.getByText(/共 3 个任务/)).toBeDefined();
});

it("上传中中止时接收当前回执，后续分包仍待上传", async () => {
  const first = deferred();
  const requests = mockUploads(async () => {
    await first.promise;
    return accepted();
  });
  await startUpload();
  await waitFor(() => expect(requests).toHaveLength(1));

  fireEvent.click(screen.getByRole("button", { name: "中止剩余上传" }));
  expect(screen.getByText(/正在等待当前文件回执/)).toBeDefined();
  first.resolve();

  await screen.findByText("已提交 1 / 3 个文件");
  expect(requests).toEqual(["a.zip"]);
  expect(screen.getAllByText("待上传")).toHaveLength(2);
});

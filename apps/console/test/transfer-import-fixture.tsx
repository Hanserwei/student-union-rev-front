import { Blob, File as NodeFile } from "node:buffer";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "antd";
import { afterEach, beforeEach, vi } from "vitest";
import { type TransferImportDataset, TransferImportPanel } from "../src/features/transfer";

export function useTransferFiles(): void {
  beforeEach(async () => {
    // jsdom 和 Node fetch 的附件实现不同，使用传输层实现让 MSW 读取真实 multipart 正文。
    const parts = await new Response("", {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    }).formData();
    vi.stubGlobal("FormData", parts.constructor);
    vi.stubGlobal("File", NodeFile);
    vi.stubGlobal("Blob", Blob);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
}

export function renderImportPanel(
  pollIntervalMs = 40,
  dataset: TransferImportDataset = "speech-samples",
): QueryClient {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <App>
        <TransferImportPanel pollIntervalMs={pollIntervalMs} defaultDataset={dataset} />
      </App>
    </QueryClientProvider>,
  );
  return client;
}

export async function selectImportFiles(files: File[]): Promise<void> {
  const input = screen.getByLabelText("导入文件", { selector: "input" });
  fireEvent.change(input, { target: { files } });
  await screen.findByRole("list", { name: "已选文件" });
}

export async function selectImportFile(name: string): Promise<void> {
  await selectImportFiles([new File(["sample"], name)]);
  await within(screen.getByRole("list", { name: "已选文件" })).findByText(name);
}

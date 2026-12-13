import { ApiProblemError } from "@student-union/api-client";
import { bundleOptions, type ImportFormValues } from "../schemas/import-form";
import {
  IMPORT_RETRY_DELAY_MS,
  IMPORT_RETRY_LIMIT,
  type UploadState,
} from "../schemas/import-queue";
import type { TransferJob } from "../schemas/transfer";
import { submitTransferImport } from "./transfer";

function waitForCapacity(signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(finish, IMPORT_RETRY_DELAY_MS);
    function finish(): void {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      resolve();
    }
    if (signal.aborted) finish();
    else signal.addEventListener("abort", finish, { once: true });
  });
}

/** 仅对 503 自动重传。其他错误可能已创建任务，须由管理员核对回执后决定是否重试。 */
export async function submitImportFile(
  value: ImportFormValues,
  file: File,
  session: AbortSignal,
  stop: AbortSignal,
  update: (state: UploadState) => void,
): Promise<TransferJob | undefined> {
  for (let retry = 0; !stop.aborted; retry++) {
    update({ status: "uploading" });
    try {
      // 中止剩余上传时仍接收当前请求的回执，避免误将已入队的分包当作待上传。退出会话则立即中断。
      return await submitTransferImport({
        ...(value.dataset === "catalog-bundle"
          ? { dataset: value.dataset, bundleOptions: bundleOptions(value) }
          : { dataset: value.dataset, writeStrategy: value.writeStrategy }),
        file,
        signal: session,
      });
    } catch (error) {
      if (
        !(error instanceof ApiProblemError) ||
        error.status !== 503 ||
        retry >= IMPORT_RETRY_LIMIT
      ) {
        throw error;
      }
      update({ status: "waiting", retry: retry + 1 });
      await waitForCapacity(stop);
    }
  }
  return undefined;
}

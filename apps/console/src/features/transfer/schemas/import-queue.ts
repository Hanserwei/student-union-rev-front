export const MAX_IMPORT_FILES = 50;
export const IMPORT_RETRY_LIMIT = 3;
export const IMPORT_RETRY_DELAY_MS = 3_000;

export type UploadState =
  | { status: "uploading" }
  | { status: "waiting"; retry: number }
  | { status: "queued"; jobId: string }
  | { status: "failed"; error: unknown };

export type UploadStates = ReadonlyMap<string, UploadState>;

/** 原件只由表单持有。正式提交清空表单后，凭任务编号继续在 Query 中追踪进度。 */
export interface ImportTracking {
  preview: boolean;
  multiple: boolean;
  jobs: { id: string; name: string }[];
}

export function importFileKey(file: File): string {
  return JSON.stringify([file.name, file.size, file.lastModified]);
}

function compareFiles(a: File, b: File): number {
  return a.name.localeCompare(b.name, undefined, { numeric: true });
}

/** 追加时保留已选文件，超出空位的新增分包按自然序截断并报告数量。 */
export function appendImportFiles(
  current: readonly File[],
  incoming: readonly File[],
): { files: File[]; overflow: number } {
  const seen = new Set(current.map(importFileKey));
  const additions = incoming.filter((file) => {
    const key = importFileKey(file);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const available = MAX_IMPORT_FILES - current.length;
  return {
    files: [...current, ...additions.sort(compareFiles).slice(0, available)].sort(compareFiles),
    overflow: Math.max(0, additions.length - available),
  };
}

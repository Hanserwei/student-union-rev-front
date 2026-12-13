import { StopOutlined } from "@ant-design/icons";
import { Button, Progress, Typography } from "antd";
import type { ReactElement } from "react";
import {
  IMPORT_RETRY_DELAY_MS,
  IMPORT_RETRY_LIMIT,
  type UploadStates,
} from "../schemas/import-queue";

interface TransferUploadProgressProps {
  total: number;
  states: UploadStates;
  busy: boolean;
  stopping: boolean;
  onStop: () => void;
}

export function TransferUploadProgress({
  total,
  states,
  busy,
  stopping,
  onStop,
}: TransferUploadProgressProps): ReactElement | null {
  if (!total || (!busy && states.size === 0)) return null;
  const entries = Array.from(states.values());
  const queued = entries.filter((entry) => entry.status === "queued").length;
  const waiting = entries.find((entry) => entry.status === "waiting");
  const failed = entries.filter((entry) => entry.status === "failed").length;
  return (
    <div className="grid min-w-0 gap-1 tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="status">
          已提交 {queued} / {total} 个文件
          {failed > 0 && <Typography.Text type="danger"> · {failed} 个提交失败</Typography.Text>}
          {stopping ? (
            <div>正在等待当前文件回执，后续文件将保留。</div>
          ) : waiting ? (
            <div>
              服务端排队已满，等待空位中… {IMPORT_RETRY_DELAY_MS / 1000} 秒后重试（{waiting.retry} /{" "}
              {IMPORT_RETRY_LIMIT}）
            </div>
          ) : null}
        </div>
        {busy && (
          <Button
            danger
            size="small"
            className="touch-target"
            icon={<StopOutlined aria-hidden="true" />}
            disabled={stopping}
            onClick={onStop}
          >
            中止剩余上传
          </Button>
        )}
      </div>
      <Progress
        percent={Math.round((queued / total) * 100)}
        status={busy ? "active" : failed ? "exception" : queued === total ? "success" : "normal"}
        showInfo={false}
        size="small"
      />
    </div>
  );
}

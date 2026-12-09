import { Alert, Button, Tag, Typography } from "antd";
import type { ReactElement } from "react";

export interface UploadQueueReport {
  total: number;
  succeeded: string[];
  failed: { name: string; detail: string };
  skipped: string[];
}

export function MemberMediaUploadReport({
  report,
  onRefresh,
}: {
  report: UploadQueueReport;
  onRefresh: () => void;
}): ReactElement {
  return (
    <Alert
      type="warning"
      showIcon
      title={`多文件上传中断：已完成 ${report.succeeded.length} / ${report.total} 个`}
      action={
        <Button size="small" autoInsertSpace={false} onClick={onRefresh}>
          刷新最新详情
        </Button>
      }
      description={
        <div className="grid gap-1.5 text-xs">
          {report.succeeded.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <Tag variant="filled" color="success" className="m-0!">
                已完成
              </Tag>
              <Typography.Text>{report.succeeded.join("、")}</Typography.Text>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1">
            <Tag variant="filled" color="error" className="m-0!">
              失败
            </Tag>
            <Typography.Text>
              {report.failed.name}（{report.failed.detail}）
            </Typography.Text>
          </div>
          {report.skipped.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <Tag variant="filled" className="m-0!">
                未上传
              </Tag>
              <Typography.Text type="secondary">{report.skipped.join("、")}</Typography.Text>
            </div>
          )}
        </div>
      }
    />
  );
}

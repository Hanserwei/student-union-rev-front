import { useQuery } from "@tanstack/react-query";
import { Button, Modal, Skeleton } from "antd";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { taskOptions } from "../api/config";
import { TaskEditor } from "./task-editor";

export function TaskDetailDialog({
  id,
  onClose,
  onSaved,
}: {
  id: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}): ReactElement {
  const query = useQuery(taskOptions(id));
  const [generation, setGeneration] = useState(0);
  if (query.data && query.isFetchedAfterMount && !query.isError)
    return (
      <TaskEditor
        key={id + generation}
        existing={{ id, row: query.data }}
        onClose={onClose}
        onSaved={onSaved}
        onRefresh={async () => {
          if ((await query.refetch()).isSuccess) setGeneration((n) => n + 1);
        }}
      />
    );
  return (
    <Modal open title="编辑任务规则" width={560} destroyOnHidden footer={null} onCancel={onClose}>
      <div className="mt-3 grid gap-3">
        {query.error ? (
          <ProblemNotice error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <Skeleton active paragraph={{ rows: 5 }} />
        )}
        <div className="flex justify-end">
          <Button htmlType="button" autoInsertSpace={false} onClick={onClose}>
            关闭
          </Button>
        </div>
      </div>
    </Modal>
  );
}

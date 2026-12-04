import { Button, Dialog, DialogContent, DialogTitle, Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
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
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogTitle>编辑任务规则</DialogTitle>
        {query.error ? (
          <ProblemNotice error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <Skeleton className="h-52" />
        )}
        <Button variant="outline" onClick={onClose}>
          关闭
        </Button>
      </DialogContent>
    </Dialog>
  );
}

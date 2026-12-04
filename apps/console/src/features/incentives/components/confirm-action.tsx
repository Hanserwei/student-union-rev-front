import { isConflictError } from "@student-union/api-client";
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle } from "@student-union/ui";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";

interface Props {
  title: string;
  description: string;
  confirm: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
  onRefresh?: () => Promise<void>;
  conflictHint?: string;
}
export function ConfirmAction({
  title,
  description,
  confirm,
  onConfirm,
  onClose,
  onRefresh,
  conflictHint,
}: Props): ReactElement {
  const mutation = useMutation({ mutationFn: onConfirm, onSuccess: onClose });
  const conflict = isConflictError(mutation.error);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
    >
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        {conflict && conflictHint && <p className="text-sm text-destructive">{conflictHint}</p>}
        <ProblemNotice
          error={mutation.error}
          onRetry={conflict && onRefresh ? () => void onRefresh() : undefined}
        />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            取消
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || conflict}>
            {mutation.isPending ? "处理中…" : confirm}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { isConflictError } from "@student-union/api-client";
import { Button, Dialog, DialogContent, DialogTitle } from "@student-union/ui";
import type { ReactElement, ReactNode } from "react";
import { ProblemNotice } from "../problem-notice";

interface EditorDialogProps {
  title: string;
  confirmLabel?: string;
  destructive?: boolean;
  children: ReactNode;
  onClose: () => void;
  onRefresh?: (() => Promise<void>) | undefined;
  onSave: () => Promise<void>;
  busy: boolean;
  error: unknown;
}
export function EditorDialog({
  title,
  confirmLabel = "保存",
  destructive,
  children,
  onClose,
  onRefresh,
  onSave,
  busy,
  error,
}: EditorDialogProps): ReactElement {
  const stale = Boolean(onRefresh) && isConflictError(error);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent>
        <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
        <form
          className="grid gap-3"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy && !stale) void onSave();
          }}
        >
          {children}
          {Boolean(error) && (
            <ProblemNotice error={error} onRetry={stale ? onRefresh : undefined} />
          )}
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
              取消
            </Button>
            <Button
              type="submit"
              variant={destructive ? "destructive" : "default"}
              disabled={busy || stale}
            >
              {busy ? "提交中…" : confirmLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

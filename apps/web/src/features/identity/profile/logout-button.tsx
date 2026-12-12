import { isUnauthorizedError } from "@student-union/api-client";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@student-union/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import { useCityCode } from "../../../lib/city";
import { changeSession, meQueryOptions } from "../api/session";
import { sessionWrite } from "../api/session-write";
import { ActionError } from "../auth/action-error";
import { clearTelegram } from "../auth/pending-telegram";

export function LogoutButton(): ReactElement | null {
  const city = useCityCode();
  const queryClient = useQueryClient();
  const me = useQuery(meQueryOptions());
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  if (!me.data) return null;
  async function logout(): Promise<void> {
    clearTelegram();
    setBusy(true);
    setError(undefined);
    try {
      await sessionWrite(queryClient, city, (client) => client.POST("/api/v1/auth/logout"));
      await changeSession(queryClient, "guest");
      setOpen(false);
    } catch (failure) {
      if (isUnauthorizedError(failure)) await changeSession(queryClient, "guest");
      setError(failure);
      if (!queryClient.getQueryData(meQueryOptions().queryKey)) setOpen(false);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) {
          setOpen(next);
          setError(undefined);
        }
      }}
    >
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            className="min-h-13 w-full rounded-2xl bg-surface-subtle text-destructive hover:text-destructive"
          />
        }
      >
        退出登录
      </DialogTrigger>
      <DialogContent>
        <DialogTitle className="text-base font-semibold">退出当前账号？</DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          退出后将以游客身份继续浏览。
        </DialogDescription>
        <ActionError error={error} />
        <div className="grid grid-cols-2 gap-2">
          <DialogClose disabled={busy} render={<Button variant="outline" />}>
            取消
          </DialogClose>
          <Button disabled={busy} variant="destructive" onClick={() => void logout()}>
            {busy ? "退出中…" : "确认退出"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

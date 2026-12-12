import type { components } from "@student-union/api-client";
import { Button, FieldError } from "@student-union/ui";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ImagePlus, RefreshCw } from "lucide-react";
import { type ReactElement, useState } from "react";
import { safeHttps } from "../../../lib/links";
import { PublicAvatar } from "../../../lib/public-avatar";
import { updateAvatar } from "../api/profile";
import { memberKey } from "../api/session";
import { ActionError } from "../auth/action-error";
import { fieldIssues } from "../auth/field-issues";

interface AvatarFormProps {
  account: components["schemas"]["MyAccount"];
  onSaved: () => Promise<void>;
  onError: (failure: unknown) => Promise<void>;
}

export function AvatarForm({ account, onSaved, onError }: AvatarFormProps): ReactElement {
  const [issue, setIssue] = useState("");
  const avatar = useMutation({
    mutationKey: ["me", memberKey(account), "avatar"],
    mutationFn: updateAvatar,
    onSuccess: onSaved,
    onError,
  });
  const telegram = account.telegram;
  const canSync = telegram?.bound && Boolean(safeHttps(telegram.avatarUrl));
  function select(file?: File): void {
    if (!file || avatar.isPending) return;
    avatar.reset();
    // 部分手机文件选择器只给出通用 MIME，以扩展名初筛，实际图片格式由服务端复核。
    const unknownType = !file.type || file.type === "application/octet-stream";
    const supported = unknownType
      ? /\.(?:jpe?g|png)$/i.test(file.name)
      : ["image/jpeg", "image/png"].includes(file.type);
    if (!supported) {
      setIssue("请选择 JPEG 或 PNG 图片。");
      return;
    }
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      setIssue("头像文件不能为空，且不能超过 5 MiB。");
      return;
    }
    setIssue("");
    avatar.mutate(file);
  }
  const issueText = issue || fieldIssues(avatar.error).file?.join("；");
  return (
    <section className="grid gap-3 rounded-2xl bg-surface-subtle p-4" aria-label="会员头像">
      <h2 className="font-semibold">会员头像</h2>
      <div className="flex items-center gap-3">
        <PublicAvatar src={account.avatarUrl} size="size-16" label="当前头像" />
        <p className="text-sm leading-relaxed text-muted-foreground">
          选择 JPEG 或 PNG 图片后即会更新公开头像，每张最大 5 MiB、1600 万像素。
        </p>
      </div>
      <label className="relative flex min-h-11 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full bg-card text-sm font-medium text-primary focus-within:outline-2 focus-within:outline-ring active:bg-muted has-[:disabled]:opacity-50">
        <ImagePlus size={17} aria-hidden />
        选择头像文件
        <input
          type="file"
          aria-label="选择头像文件"
          accept="image/jpeg,image/png,.jpg,.jpeg,.png"
          disabled={avatar.isPending}
          className="absolute inset-0 w-full cursor-pointer text-base opacity-0"
          onChange={(event) => {
            select(event.currentTarget.files?.[0]);
            event.currentTarget.value = "";
          }}
        />
      </label>
      {canSync ? (
        <Button
          variant="ghost"
          className="rounded-full bg-card"
          type="button"
          disabled={avatar.isPending}
          onClick={() => {
            setIssue("");
            avatar.mutate("telegram");
          }}
        >
          <RefreshCw size={16} aria-hidden />
          同步 Telegram 头像
        </Button>
      ) : telegram?.bound ? (
        <p className="text-sm leading-relaxed text-muted-foreground">
          已绑定的 Telegram 账号没有可同步的头像。
        </p>
      ) : (
        <Link
          to="/me/security"
          className="inline-flex min-h-11 items-center justify-center text-sm font-medium text-primary"
        >
          绑定 Telegram 后可同步头像
        </Link>
      )}
      {issueText && <FieldError>{issueText}</FieldError>}
      <ActionError error={avatar.error} />
      {avatar.isPending && (
        <p role="status" className="text-sm leading-relaxed text-muted-foreground">
          正在更新头像…
        </p>
      )}
      {avatar.isSuccess && (
        <p role="status" className="text-sm text-success">
          头像已更新。
        </p>
      )}
    </section>
  );
}

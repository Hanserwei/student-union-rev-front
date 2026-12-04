import { Button, Card } from "@student-union/ui";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactElement, useState } from "react";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { revokeSessions, setAccountStatus, unlinkTelegram } from "../api/governance";
import { type UserDetail, usersKey } from "../api/queries";
import { CityGrantEditor } from "./city-grant-editor";
import { GrantEditor } from "./grant-editor";
import { PasswordEditor } from "./password-editor";

interface GovernanceProps {
  user: UserDetail;
  userId: string;
  self: boolean;
  refreshing: boolean;
  onRefresh: () => Promise<void>;
}
export function GovernancePanel({
  user,
  userId,
  self,
  refreshing,
  onRefresh,
}: GovernanceProps): ReactElement {
  const client = useQueryClient();
  const [notice, setNotice] = useState("");
  // 以打开编辑器时看到的资料和版本进行替换。背景重取不能悄悄升级 expectedVersion。
  const [editor, setEditor] = useState<{
    kind: "roles" | "cities" | "password";
    user: UserDetail;
  } | null>(null);
  async function finished(message: string): Promise<void> {
    setNotice(message);
    await Promise.all([
      client.invalidateQueries({ queryKey: usersKey }),
      client.invalidateQueries({ queryKey: ["console", "admin", "audit-logs"] }),
    ]);
  }
  async function refresh(): Promise<void> {
    setEditor(null);
    await onRefresh();
  }
  const activate = user.status === "SUSPENDED";
  const reviewer = user.roles?.includes("REVIEWER") ?? false;
  const canAssign = reviewer && user.status === "ACTIVE";
  const common = {
    userId,
    self,
    onClose: () => setEditor(null),
    onRefresh: refresh,
    onSuccess: finished,
  };
  return (
    <Card className="grid gap-3">
      <h2 className="font-semibold">治理操作</h2>
      {self && (
        <p className="rounded-md border border-warning/40 bg-warning/10 p-2 text-sm">
          当前登录账号受自锁保护。停用、重置密码和吊销全部会话已禁用，管理员角色须保留。
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <ReasonDialog
          title={activate ? "恢复激活" : "停用账号"}
          description={
            activate
              ? "恢复后会员需重新登录，已吊销的会话持续失效。"
              : "停用将同时吊销全部活跃会话，恢复后会员需重新登录。"
          }
          disabled={refreshing || !user.status || (!activate && self)}
          onRefresh={() => void refresh()}
          onConfirm={async (reason) => {
            await setAccountStatus(userId, activate, { reason, expectedVersion: user.version });
            await finished(activate ? "会员已恢复激活。" : "账号已停用，全部活跃会话已吊销。");
          }}
        />
        <Button
          variant="outline"
          disabled={self || refreshing}
          onClick={() => setEditor({ kind: "password", user })}
        >
          重置密码
        </Button>
        <ReasonDialog
          title="吊销全部会话"
          description="该会员将在所有设备上退出，需重新登录。"
          disabled={self || refreshing}
          onRefresh={() => void refresh()}
          onConfirm={async (reason) => {
            const count = await revokeSessions(userId, reason);
            await finished(`实际吊销 ${count} 台设备的会话。`);
          }}
        />
        <Button
          variant="outline"
          disabled={refreshing}
          onClick={() => setEditor({ kind: "roles", user })}
        >
          替换角色
        </Button>
        <Button
          variant="outline"
          disabled={!canAssign || refreshing}
          onClick={() => setEditor({ kind: "cities", user })}
        >
          替换动态分城
        </Button>
        <ReasonDialog
          title="解绑 Telegram"
          description="解绑后保留既有邀请资格事件与奖励流水。"
          disabled={refreshing || user.telegram?.bound !== true}
          onRefresh={() => void refresh()}
          onConfirm={async (reason) => {
            await unlinkTelegram(userId, { reason, expectedVersion: user.version });
            await finished("Telegram 已解绑。");
          }}
        />
      </div>
      {!canAssign && (
        <p className="text-sm text-muted-foreground">
          {reviewer
            ? "账号停用期间无法分配审核城市。"
            : "该会员没有审核员角色，暂不可分配审核城市。"}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm font-medium text-success">
          {notice}
        </p>
      )}
      {editor?.kind === "password" && <PasswordEditor {...common} version={editor.user.version} />}
      {editor?.kind === "roles" && <GrantEditor {...common} kind="roles" user={editor.user} />}
      {editor?.kind === "cities" && <CityGrantEditor {...common} user={editor.user} />}
    </Card>
  );
}

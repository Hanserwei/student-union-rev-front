import { useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Card, Space, Typography } from "antd";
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
    <Card
      size="small"
      title={
        <Typography.Title level={4} className="m-0!">
          治理操作
        </Typography.Title>
      }
    >
      <div className="grid gap-3">
        {self && (
          <Alert
            type="warning"
            showIcon
            title="当前登录账号受自锁保护。停用、重置密码和吊销全部会话已禁用，管理员角色须保留。"
          />
        )}
        <Space size="small" wrap>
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
            autoInsertSpace={false}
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
            autoInsertSpace={false}
            disabled={refreshing}
            onClick={() => setEditor({ kind: "roles", user })}
          >
            替换角色
          </Button>
          <Button
            autoInsertSpace={false}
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
        </Space>
        {!canAssign && (
          <Typography.Text type="secondary">
            {reviewer
              ? "账号停用期间无法分配审核城市。"
              : "该会员没有审核员角色，暂不可分配审核城市。"}
          </Typography.Text>
        )}
        {notice && <Alert type="success" showIcon title={<span role="status">{notice}</span>} />}
        {editor?.kind === "password" && (
          <PasswordEditor {...common} version={editor.user.version} />
        )}
        {editor?.kind === "roles" && <GrantEditor {...common} kind="roles" user={editor.user} />}
        {editor?.kind === "cities" && <CityGrantEditor {...common} user={editor.user} />}
      </div>
    </Card>
  );
}

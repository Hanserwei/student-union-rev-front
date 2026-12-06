import { Button, Modal, Typography } from "antd";
import type { ReactElement } from "react";
import type { Tag, TagGroup } from "../api/tags";
import { summarizeGroupReferences } from "./tag-helpers";

export type BlockedDeletion = { kind: "group"; value: TagGroup } | { kind: "tag"; value: Tag };

interface DeleteBlockedModalProps {
  target: BlockedDeletion;
  busy: boolean;
  onDisableInstead: (target: BlockedDeletion) => Promise<void>;
  onClose: () => void;
}

/**
 * 当标签组内仍有标签或标签仍存在历史引用时，替代禁用按钮的说明弹窗，并引导启用态对象一键改为停用。
 */
export function DeleteBlockedModal({
  target,
  busy,
  onDisableInstead,
  onClose,
}: DeleteBlockedModalProps): ReactElement {
  const isGroup = target.kind === "group";
  const label = target.value.name ?? target.value.code ?? (isGroup ? "标签组" : "标签");
  const canDisable = target.value.enabled;

  let description: string;
  if (isGroup) {
    const { tagCount, listingCount, collectionCount } = summarizeGroupReferences(target.value);
    description = `标签组「${label}」下仍有 ${tagCount} 个标签（档案引用合计 ${listingCount} 次，专区引用合计 ${collectionCount} 次），无法直接删除。`;
  } else {
    description = `标签「${label}」仍被 ${target.value.listingCount} 个档案、${target.value.collectionCount} 个专区引用，无法删除。`;
  }

  return (
    <Modal
      open
      title={isGroup ? "无法删除标签组" : "无法删除标签"}
      destroyOnHidden
      closable={!busy}
      keyboard={!busy}
      mask={{ closable: false }}
      onCancel={() => {
        if (!busy) onClose();
      }}
      footer={
        <div className="flex justify-end gap-2">
          <Button autoInsertSpace={false} disabled={busy} onClick={onClose}>
            {canDisable ? "取消" : "知道了"}
          </Button>
          {canDisable && (
            <Button
              type="primary"
              autoInsertSpace={false}
              loading={busy}
              onClick={() => void onDisableInstead(target)}
            >
              改为停用
            </Button>
          )}
        </div>
      }
    >
      <Typography.Paragraph className="mt-2! mb-0! text-[15px]! leading-relaxed!">
        {description}
        {canDisable && "停用后会从公开筛选中隐藏，已有引用会保留。"}
      </Typography.Paragraph>
    </Modal>
  );
}

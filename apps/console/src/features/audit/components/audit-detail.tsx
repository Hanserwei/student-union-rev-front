import {
  Button,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@student-union/ui";
import type { ReactElement } from "react";
import type { AuditRecord } from "../api/audit-logs";

function formatDetail(value: unknown): string {
  if (value === undefined) return "没有记录操作详情。";
  if (typeof value === "string") {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  return JSON.stringify(value, null, 2);
}

export function AuditDetail({ record }: { record: AuditRecord }): ReactElement {
  return (
    <DrawerContent>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <DrawerTitle className="text-base font-semibold">审计详情</DrawerTitle>
        <DrawerClose render={<Button size="sm" variant="outline" />}>关闭</DrawerClose>
      </div>
      <DrawerDescription className="text-sm text-muted-foreground wrap-anywhere">
        {record.module ?? "未知模块"} / {record.action ?? "未知动作"} ·{" "}
        {record.targetId ?? "未记录目标"}
      </DrawerDescription>
      <pre className="min-w-0 overflow-auto rounded-lg bg-muted p-3 font-mono text-sm whitespace-pre-wrap wrap-anywhere">
        {formatDetail(record.detailJson)}
      </pre>
    </DrawerContent>
  );
}

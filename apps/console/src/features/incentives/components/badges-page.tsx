import { useQuery } from "@tanstack/react-query";
import { Button, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { DataTable } from "../../../lib/data-table";
import { type Badge, badgesOptions } from "../api/config";
import { thresholdHint } from "../schemas/config";
import { BadgeEditor } from "./badge-editor";

export function BadgesPage(): ReactElement {
  const query = useQuery(badgesOptions);
  const [editing, setEditing] = useState<{ row: Badge; ladder: Badge[]; code: string }>();
  const close = () => setEditing(undefined);
  const refresh = async () => {
    await query.refetch();
    close();
  };

  return (
    <section className="grid min-w-0 gap-4 tabular-nums">
      <header>
        <Typography.Title level={3} className="m-0!">
          徽章配置
        </Typography.Title>
        <Typography.Paragraph type="secondary" className="mt-1! mb-0!">
          {thresholdHint}。
        </Typography.Paragraph>
      </header>
      <DataTable
        rows={query.data ?? []}
        loading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        rowKey={(r) => r.tierLevel}
        emptyText="尚无徽章配置"
        columns={[
          { header: "等级", cell: (r) => `第 ${r.tierLevel} 级` },
          {
            header: "徽章",
            cell: (r) => (
              <div>
                <strong>{r.name}</strong>
                <Typography.Text type="secondary" className="block font-mono text-xs">
                  {r.code}
                </Typography.Text>
              </div>
            ),
          },
          { header: "信誉门槛", cell: (r) => r.requiredReputation },
          {
            header: "状态",
            cell: (r) => (
              <Tag variant="filled" color={r.enabled ? "success" : "default"} className="m-0!">
                {r.enabled ? "已启用" : "已停用"}
              </Tag>
            ),
          },
          { header: "版本", cell: (r) => r.version },
          {
            header: "操作",
            cell: (r) => (
              <Button
                size="small"
                autoInsertSpace={false}
                disabled={!r.code}
                onClick={() => {
                  if (r.code && query.data)
                    setEditing({ row: r, ladder: query.data, code: r.code });
                }}
              >
                编辑徽章
              </Button>
            ),
          },
        ]}
      />
      {editing && <BadgeEditor {...editing} onClose={close} onRefresh={refresh} />}
    </section>
  );
}

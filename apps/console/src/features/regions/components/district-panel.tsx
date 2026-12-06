import { CloseOutlined, PlusOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Card, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { DataTable } from "../../../lib/data-table";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { RowActions } from "../../../lib/row-actions";
import { type District, deleteDistrict, districtOptions, regionsKey } from "../api/regions";
import { DistrictEditor } from "./district-editor";

export function DistrictPanel({
  cityCode,
  cityName,
  onClose,
}: {
  cityCode: string;
  cityName: string;
  onClose: () => void;
}): ReactElement {
  const districts = useQuery(districtOptions(cityCode));
  const cache = useQueryClient();
  const { message } = App.useApp();
  const [edit, setEdit] = useState<District | "new">();
  const [deleteTarget, setDeleteTarget] = useState<District>();

  async function refresh(): Promise<void> {
    await cache.invalidateQueries({ queryKey: regionsKey });
    setEdit(undefined);
  }

  return (
    <Card
      size="small"
      title={`${cityName} · 行政区`}
      extra={
        <Space size="small">
          <Button
            size="small"
            autoInsertSpace={false}
            icon={<PlusOutlined aria-hidden="true" />}
            onClick={() => setEdit("new")}
          >
            新增行政区
          </Button>
          <Button
            type="text"
            size="small"
            autoInsertSpace={false}
            icon={<CloseOutlined aria-hidden="true" />}
            onClick={onClose}
          >
            关闭
          </Button>
        </Space>
      }
    >
      <DataTable
        rows={districts.data ?? []}
        rowKey={(r) => r.id ?? r.code ?? r.name ?? ""}
        loading={districts.isPending}
        error={districts.error}
        onRetry={() => void districts.refetch()}
        emptyText="此城市尚无行政区。"
        columns={[
          {
            header: "行政区",
            cell: (d) => (
              <div>
                <div>{d.name}</div>
                <Typography.Text type="secondary" className="font-mono text-xs">
                  {d.code}
                </Typography.Text>
              </div>
            ),
          },
          { header: "排序", cell: (d) => <span className="tabular-nums">{d.sortOrder}</span> },
          {
            header: "状态",
            cell: (d) => (
              <Tag variant="filled" color={d.enabled ? "success" : "default"}>
                {d.enabled ? "启用" : "停用"}
              </Tag>
            ),
          },
          {
            header: "操作",
            cell: (d) => (
              <RowActions
                label={d.name ?? d.code ?? "行政区"}
                disabled={!d.id}
                items={[
                  { label: "编辑行政区", onClick: () => setEdit(d) },
                  {
                    label: "删除行政区",
                    destructive: true,
                    separatorBefore: true,
                    disabled: d.enabled,
                    ...(d.enabled ? { disabledReason: "请先停用后再删除" } : {}),
                    onClick: () => setDeleteTarget(d),
                  },
                ]}
              />
            ),
          },
        ]}
      />
      {deleteTarget && (
        <ReasonDialog
          title="删除行政区"
          description={`即将永久删除「${cityName}」下的行政区「${deleteTarget.name ?? deleteTarget.code}」（${deleteTarget.code}），删除后不可恢复。`}
          onConfirm={async (reason) => {
            await deleteDistrict(cityCode, deleteTarget, reason);
            message.success("已删除行政区");
            await refresh();
          }}
          onDismiss={() => setDeleteTarget(undefined)}
          onRefresh={() => void refresh()}
        />
      )}
      {edit && (
        <DistrictEditor
          cityCode={cityCode}
          district={edit === "new" ? undefined : edit}
          onClose={() => setEdit(undefined)}
          onRefresh={refresh}
        />
      )}
    </Card>
  );
}

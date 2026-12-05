import { CloseOutlined, PlusOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { DataTable } from "../../../lib/data-table";
import { type District, districtOptions, regionsKey } from "../api/regions";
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
  const [edit, setEdit] = useState<District | "new">();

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
              <Button
                type="link"
                size="small"
                autoInsertSpace={false}
                disabled={!d.id}
                onClick={() => setEdit(d)}
              >
                编辑行政区
              </Button>
            ),
          },
        ]}
      />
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

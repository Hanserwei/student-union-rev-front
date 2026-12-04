import { Button, Card } from "@student-union/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
    <Card className="grid content-start gap-3">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-semibold">{cityName} · 行政区</h2>
        <Button variant="ghost" size="sm" onClick={onClose}>
          关闭
        </Button>
      </div>
      <Button className="justify-self-start" variant="outline" onClick={() => setEdit("new")}>
        新增行政区
      </Button>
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
                {d.name}
                <div className="font-mono text-xs text-muted-foreground">{d.code}</div>
              </div>
            ),
          },
          { header: "排序", cell: (d) => d.sortOrder },
          { header: "状态", cell: (d) => (d.enabled ? "启用" : "停用") },
          {
            header: "操作",
            cell: (d) => (
              <Button variant="ghost" size="sm" disabled={!d.id} onClick={() => setEdit(d)}>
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

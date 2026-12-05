import { useQuery } from "@tanstack/react-query";
import { Card, Checkbox, Skeleton, Space, Typography } from "antd";
import type { ReactElement } from "react";
import { tagGroupOptions } from "../features/tags";
import { ProblemNotice } from "./problem-notice";

export function CatalogTags({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}): ReactElement {
  const groups = useQuery(tagGroupOptions());
  if (groups.isPending) return <Skeleton active paragraph={{ rows: 2 }} title={false} />;
  if (groups.isError)
    return <ProblemNotice error={groups.error} onRetry={() => void groups.refetch()} />;
  return (
    <Card size="small" title="标签选择">
      {!groups.data.some((g) => g.tags?.length) ? (
        <Typography.Text type="secondary">标签字典暂无可选项。</Typography.Text>
      ) : (
        <Space orientation="vertical" size="small" className="w-full">
          {groups.data.map((g) => (
            <div key={g.id ?? g.code} className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <Typography.Text type="secondary" className="text-sm">
                {g.name}
              </Typography.Text>
              {g.tags?.map((t) => {
                const id = t.id;
                if (!id) return null;
                const checked = value.includes(id);
                return (
                  <Checkbox
                    key={id}
                    checked={checked}
                    disabled={(!g.enabled || !t.enabled) && !checked}
                    onChange={(event) =>
                      onChange(
                        event.target.checked ? [...value, id] : value.filter((x) => x !== id),
                      )
                    }
                  >
                    {t.name ?? t.code}
                  </Checkbox>
                );
              })}
            </div>
          ))}
        </Space>
      )}
    </Card>
  );
}

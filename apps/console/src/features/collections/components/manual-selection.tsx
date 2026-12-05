import type { components } from "@student-union/api-client";
import { useQuery } from "@tanstack/react-query";
import { Button, Col, Empty, Input, Row, Skeleton, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { catalogPageCount } from "../../../lib/catalog-search";
import { ProblemNotice } from "../../../lib/problem-notice";
import { listingOptions } from "../../listings";

type Selection = components["schemas"]["CollectionSelection"];

export function ManualSelection({
  cityCode,
  value,
  onChange,
}: {
  cityCode: string;
  value: Selection[];
  onChange: (v: Selection[]) => void;
}): ReactElement {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const result = useQuery({
    ...listingOptions({ cityCode, q: search.trim() || null, page, size: 10 }),
    enabled: Boolean(cityCode),
  });
  const rows = result.data?.items ?? [];
  const [labels, setLabels] = useState<Record<string, string>>({});

  function reorder(from: number, to: number): void {
    const moved = [...value];
    const [item] = moved.splice(from, 1);
    if (!item || to < 0 || to >= value.length) return;
    moved.splice(to, 0, item);
    onChange(moved.map((s, sortOrder) => ({ ...s, sortOrder })));
  }

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={12}>
        <section className="grid content-start gap-2">
          <Typography.Text strong>同城档案</Typography.Text>
          <Input.Search
            aria-label="检索同城档案"
            placeholder="输入编号或花名"
            allowClear
            disabled={!cityCode}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            onSearch={(next) => {
              setSearch(next);
              setPage(0);
            }}
          />
          {!cityCode ? (
            <Typography.Text type="secondary">请先选择所属城市。</Typography.Text>
          ) : result.isPending ? (
            <Skeleton active paragraph={{ rows: 3 }} title={false} />
          ) : result.isError ? (
            <ProblemNotice error={result.error} onRetry={() => void result.refetch()} />
          ) : (
            <>
              {!rows.length ? (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="未找到同城档案，可更换关键词。"
                />
              ) : (
                <ul className="m-0 list-none divide-y divide-[var(--ant-color-border-secondary)] p-0">
                  {rows.map((row) => {
                    const id = row.id;
                    if (!id || row.cityCode !== cityCode) return null;
                    const label =
                      [row.displayCode, row.stageName].filter(Boolean).join(" · ") || id;
                    return (
                      <li
                        key={id}
                        className="flex items-center justify-between gap-2 py-1.5 text-sm"
                      >
                        <span className="truncate">{label}</span>
                        <Button
                          htmlType="button"
                          size="small"
                          autoInsertSpace={false}
                          disabled={value.some((s) => s.listingId === id)}
                          onClick={() => {
                            setLabels({ ...labels, [id]: label });
                            onChange([...value, { listingId: id, sortOrder: value.length }]);
                          }}
                        >
                          选入
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                  htmlType="button"
                  size="small"
                  autoInsertSpace={false}
                  disabled={page === 0}
                  onClick={() => setPage((n) => n - 1)}
                >
                  上一页
                </Button>
                <Typography.Text type="secondary" className="text-xs tabular-nums">
                  第 {page + 1} 页
                </Typography.Text>
                <Button
                  htmlType="button"
                  size="small"
                  autoInsertSpace={false}
                  disabled={page + 1 >= catalogPageCount(result.data?.totalElements ?? 0, 10)}
                  onClick={() => setPage((n) => n + 1)}
                >
                  下一页
                </Button>
              </div>
            </>
          )}
        </section>
      </Col>
      <Col xs={24} md={12}>
        <section className="grid content-start gap-2">
          <Space size="small">
            <Typography.Text strong>选入顺序</Typography.Text>
            <Tag variant="filled" color={value.length > 0 ? "processing" : "default"}>
              {value.length}
            </Tag>
          </Space>
          {!value.length ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="尚未选入档案。" />
          ) : (
            <ol className="m-0 grid list-none gap-1.5 p-0">
              {value.map((selection, index) => (
                <li
                  key={selection.listingId}
                  className="flex flex-wrap items-center gap-1 rounded-md bg-[var(--ant-color-fill-tertiary)] px-2 py-1 text-xs"
                >
                  <span className="min-w-0 flex-1 truncate tabular-nums">
                    {index + 1}.{" "}
                    {labels[selection.listingId] ??
                      rows.find((r) => r.id === selection.listingId)?.displayCode ??
                      selection.listingId}
                  </span>
                  <Button
                    type="text"
                    size="small"
                    htmlType="button"
                    autoInsertSpace={false}
                    disabled={index === 0}
                    onClick={() => reorder(index, index - 1)}
                  >
                    上移
                  </Button>
                  <Button
                    type="text"
                    size="small"
                    htmlType="button"
                    autoInsertSpace={false}
                    disabled={index === value.length - 1}
                    onClick={() => reorder(index, index + 1)}
                  >
                    下移
                  </Button>
                  <Button
                    type="text"
                    size="small"
                    danger
                    htmlType="button"
                    autoInsertSpace={false}
                    onClick={() =>
                      onChange(value.filter((x) => x.listingId !== selection.listingId))
                    }
                  >
                    移除
                  </Button>
                </li>
              ))}
            </ol>
          )}
        </section>
      </Col>
    </Row>
  );
}

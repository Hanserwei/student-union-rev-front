import type { components } from "@student-union/api-client";
import { useQuery } from "@tanstack/react-query";
import { Button, Checkbox, Col, Empty, Input, Row, Skeleton, Space, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { catalogPageCount } from "../../../lib/catalog-search";
import { ProblemNotice } from "../../../lib/problem-notice";
import { listingOptions } from "../../listings";
import { ManualSelectionPicked } from "./manual-selection-picked";

type Selection = components["schemas"]["CollectionSelection"];

interface CandidateItem {
  id: string;
  label: string;
  picked: boolean;
}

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
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [candidateState, setCandidateState] = useState<{ key: string; ids: string[] }>({
    key: "",
    ids: [],
  });

  const result = useQuery({
    ...listingOptions({ cityCode, q: search.trim() || null, page, size: 10 }),
    enabled: Boolean(cityCode),
  });
  const rows = result.data?.items ?? [];
  const pickedSet = new Set(value.map((item) => item.listingId));
  const pageKey = `${cityCode}:${search}:${page}`;

  const candidates: CandidateItem[] = [];
  for (const row of rows) {
    const id = row.id;
    if (!id || row.cityCode !== cityCode) continue;
    const label = [row.displayCode, row.stageName].filter(Boolean).join(" · ") || id;
    candidates.push({ id, label, picked: pickedSet.has(id) });
  }
  const unpickedCandidates = candidates.filter((item) => !item.picked);
  const unpickedIdSet = new Set(unpickedCandidates.map((item) => item.id));

  // Why: 翻页或变更检索词时即时清空候选勾选，避免把上一页不可见档案误选入专区。
  const rawChecked = candidateState.key === pageKey ? candidateState.ids : [];
  const checkedCandidateIds = rawChecked.filter((id) => unpickedIdSet.has(id));
  const checkedCandidateSet = new Set(checkedCandidateIds);

  function setCheckedCandidates(ids: string[]): void {
    setCandidateState({ key: pageKey, ids });
  }

  function toggleCandidate(id: string, checked: boolean): void {
    if (!checked) {
      setCheckedCandidates(checkedCandidateIds.filter((item) => item !== id));
      return;
    }
    if (!checkedCandidateSet.has(id)) {
      setCheckedCandidates([...checkedCandidateIds, id]);
    }
  }

  function selectAllUnpicked(): void {
    setCheckedCandidates(unpickedCandidates.map((item) => item.id));
  }

  function addBatch(): void {
    if (checkedCandidateIds.length === 0) return;
    const toAdd = unpickedCandidates.filter((item) => checkedCandidateSet.has(item.id));
    if (toAdd.length === 0) return;

    const nextLabels = { ...labels };
    for (const item of toAdd) nextLabels[item.id] = item.label;
    setLabels(nextLabels);
    setCheckedCandidates([]);

    const merged = [...value, ...toAdd.map((item) => ({ listingId: item.id, sortOrder: 0 }))].map(
      (item, sortOrder) => ({ ...item, sortOrder }),
    );
    onChange(merged);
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
              {!candidates.length ? (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="未找到同城档案，可更换关键词。"
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[var(--ant-color-fill-quaternary)] px-2 py-1.5">
                    <Button
                      htmlType="button"
                      size="small"
                      autoInsertSpace={false}
                      disabled={unpickedCandidates.length === 0}
                      onClick={selectAllUnpicked}
                    >
                      全选当前页未选入
                    </Button>
                    <Space size="small">
                      {checkedCandidateIds.length > 0 && (
                        <Button
                          htmlType="button"
                          type="link"
                          size="small"
                          autoInsertSpace={false}
                          onClick={() => setCheckedCandidates([])}
                          className="px-1!"
                        >
                          取消勾选
                        </Button>
                      )}
                      <Button
                        htmlType="button"
                        type="primary"
                        size="small"
                        autoInsertSpace={false}
                        disabled={checkedCandidateIds.length === 0}
                        onClick={addBatch}
                      >
                        批量选入（{checkedCandidateIds.length}）
                      </Button>
                    </Space>
                  </div>
                  <ul className="m-0 list-none divide-y divide-[var(--ant-color-border-secondary)] p-0">
                    {candidates.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 py-1.5 text-sm"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <Checkbox
                            aria-label={`勾选候选 ${item.label}`}
                            checked={checkedCandidateSet.has(item.id)}
                            disabled={item.picked}
                            onChange={(event) => toggleCandidate(item.id, event.target.checked)}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>
                        <Button
                          htmlType="button"
                          size="small"
                          autoInsertSpace={false}
                          disabled={item.picked}
                          onClick={() => {
                            setLabels({ ...labels, [item.id]: item.label });
                            setCheckedCandidates(
                              checkedCandidateIds.filter((candidateId) => candidateId !== item.id),
                            );
                            onChange(
                              [...value, { listingId: item.id, sortOrder: value.length }].map(
                                (selection, sortOrder) => ({ ...selection, sortOrder }),
                              ),
                            );
                          }}
                        >
                          选入
                        </Button>
                      </li>
                    ))}
                  </ul>
                </>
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
        <ManualSelectionPicked
          value={value}
          resolveLabel={(listingId) =>
            labels[listingId] ?? rows.find((row) => row.id === listingId)?.displayCode ?? listingId
          }
          onChange={onChange}
        />
      </Col>
    </Row>
  );
}

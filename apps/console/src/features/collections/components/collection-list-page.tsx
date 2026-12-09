import { OrderedListOutlined, PlusOutlined } from "@ant-design/icons";
import type { components } from "@student-union/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { App, Button, Card, Col, Row, Space, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { useTableSelection } from "../../../lib/batch";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { catalogPageSearch, publishLabels } from "../../../lib/catalog-search";
import { CatalogSelect, selectOptions } from "../../../lib/catalog-select";
import { DataTable } from "../../../lib/data-table";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { RowActions } from "../../../lib/row-actions";
import { StatusBadge } from "../../../lib/status-badge";
import {
  collectionKey,
  collectionOptions,
  deleteCollection,
  publishCollection,
} from "../api/collections";
import { modeLabels } from "../schemas/collection-form";
import { CollectionBatchActions } from "./collection-batch-actions";
import { CollectionReorderDialog } from "./collection-reorder-dialog";

const route = getRouteApi("/admin/collections/");
type CollectionRow = components["schemas"]["AdminCollectionRow"];

export function CollectionListPage(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const client = useQueryClient();
  const { message } = App.useApp();
  const [deleteTarget, setDeleteTarget] = useState<CollectionRow>();
  const [reordering, setReordering] = useState(false);
  const set = (s: Partial<typeof search>) =>
    void navigate({ search: { ...search, page: 0, ...s }, replace: true });
  const { cityCode, publishStatus, page, size } = search;
  const list = useQuery(
    collectionOptions({
      cityCode: cityCode || null,
      publishStatus: publishStatus || null,
      page,
      size,
    }),
  );
  const rows = list.data?.items ?? [];
  const resetKey = JSON.stringify([cityCode, publishStatus, page, size]);
  const selection = useTableSelection({
    rows,
    getRowKey: (row) => row.id ?? "",
    resetKey,
  });

  async function refreshAll(): Promise<void> {
    await client.invalidateQueries({ queryKey: collectionKey });
  }

  const togglePublish = useMutation({
    mutationFn: async (row: CollectionRow) => {
      if (!row.id) throw new Error("缺少专区标识。");
      const nextPublished = row.publishStatus !== "PUBLISHED";
      await publishCollection(
        row.id,
        { cityCode: row.cityCode ?? cityCode, expectedVersion: row.version },
        nextPublished,
      );
      return nextPublished;
    },
    onSuccess: async (nextPublished) => {
      message.success(nextPublished ? "已发布专区" : "已下架专区");
      await refreshAll();
    },
  });

  return (
    <div className="grid min-w-0 gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <Typography.Title level={3} className="m-0!">
          专区管理
        </Typography.Title>
        <Space size="small">
          <Button
            autoInsertSpace={false}
            icon={<OrderedListOutlined aria-hidden="true" />}
            onClick={() => setReordering(true)}
          >
            调整排序
          </Button>
          <Button
            type="primary"
            autoInsertSpace={false}
            icon={<PlusOutlined aria-hidden="true" />}
            onClick={() => void navigate({ to: "/admin/collections/new", search: { cityCode } })}
          >
            新建专区
          </Button>
        </Space>
      </header>
      <Card size="small">
        <Row gutter={[12, 12]}>
          <Col xs={24} sm={12} md={8}>
            <CatalogCityField filter value={cityCode} onChange={(v) => set({ cityCode: v })} />
          </Col>
          <Col xs={24} sm={12} md={8}>
            <CatalogSelect
              label="发布状态"
              value={publishStatus}
              options={selectOptions(publishLabels, "全部状态")}
              onChange={(s) =>
                set({ publishStatus: catalogPageSearch.shape.publishStatus.parse(s) })
              }
            />
          </Col>
        </Row>
      </Card>
      {togglePublish.error && (
        <ProblemNotice
          error={togglePublish.error}
          onRetry={() => {
            togglePublish.reset();
            void refreshAll();
          }}
        />
      )}
      <CollectionBatchActions key={selection.resetKey} cityCode={cityCode} selection={selection} />
      <DataTable
        rows={rows}
        rowKey={(r) => r.id ?? r.slug ?? ""}
        selection={{
          selectedKeys: selection.selectedKeys,
          onChange: selection.setSelectedKeys,
          getCheckboxProps: (r) => ({ disabled: !r.id }),
        }}
        loading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        onReset={() => void navigate({ search: {} })}
        emptyText="没有符合条件的专区"
        pagination={{
          page,
          size,
          totalElements: list.data?.totalElements,
          revalidating: list.fetchStatus !== "idle",
          onChange: (nextPage, nextSize) => set({ page: nextPage, size: nextSize }),
        }}
        columns={[
          {
            header: "专区名称",
            cell: (r) =>
              r.id ? (
                <Link
                  className="text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
                  to="/admin/collections/$collectionId"
                  params={{ collectionId: r.id }}
                  search={{ cityCode: r.cityCode ?? cityCode }}
                >
                  {r.title ?? r.slug}
                </Link>
              ) : (
                r.title
              ),
          },
          { header: "城市", cell: (r) => r.cityCode },
          {
            header: "路径",
            cell: (r) => <Typography.Text className="font-mono text-xs">{r.slug}</Typography.Text>,
          },
          {
            header: "选档方式",
            cell: (r) => (r.ruleMode ? <Tag variant="filled">{modeLabels[r.ruleMode]}</Tag> : "—"),
          },
          {
            header: "发布状态",
            cell: (r) => <StatusBadge labels={publishLabels} value={r.publishStatus} />,
          },
          { header: "排序", cell: (r) => <span className="tabular-nums">{r.sortOrder}</span> },
          {
            header: "操作",
            cell: (r) => {
              const published = r.publishStatus === "PUBLISHED";
              return (
                <RowActions
                  label={r.title ?? r.slug ?? "专区"}
                  disabled={!r.id}
                  items={[
                    {
                      label: published ? "下架" : "发布",
                      destructive: published,
                      disabled: togglePublish.isPending,
                      onClick: () => togglePublish.mutate(r),
                    },
                    {
                      label: "删除",
                      destructive: true,
                      separatorBefore: true,
                      disabled: published,
                      ...(published ? { disabledReason: "请先下架后再删除" } : {}),
                      onClick: () => {
                        togglePublish.reset();
                        setDeleteTarget(r);
                      },
                    },
                  ]}
                />
              );
            },
          },
        ]}
      />
      {reordering && (
        <CollectionReorderDialog
          initialCityCode={cityCode}
          onClose={() => setReordering(false)}
          onSaved={refreshAll}
        />
      )}
      {deleteTarget && (
        <ReasonDialog
          title="删除专区"
          description={`即将永久删除专区「${deleteTarget.title ?? deleteTarget.slug ?? deleteTarget.id}」（${deleteTarget.slug ?? deleteTarget.id}），删除后不可恢复。`}
          onDismiss={() => setDeleteTarget(undefined)}
          onRefresh={() => void refreshAll()}
          onConfirm={async (reason) => {
            if (!deleteTarget.id) throw new Error("缺少专区标识。");
            await deleteCollection(
              deleteTarget.id,
              deleteTarget.cityCode ?? cityCode,
              deleteTarget.version,
              reason,
            );
            message.success("已删除专区");
            await refreshAll();
          }}
        />
      )}
    </div>
  );
}

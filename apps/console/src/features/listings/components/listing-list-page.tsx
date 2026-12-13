import { PlusOutlined, UploadOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Button, Card, Col, Form, Input, Row, Skeleton, Space, Statistic, Typography } from "antd";
import type { ReactElement } from "react";
import { useTableSelection } from "../../../lib/batch";
import { CatalogCityField } from "../../../lib/catalog-city-field";
import { publishLabels } from "../../../lib/catalog-search";
import { CatalogSelect, selectOptions } from "../../../lib/catalog-select";
import { CsvExportButton } from "../../../lib/csv-export-button";
import { DataTable } from "../../../lib/data-table";
import { defaultCsvFilename } from "../../../lib/export-csv";
import { ProblemNotice } from "../../../lib/problem-notice";
import { StatusBadge } from "../../../lib/status-badge";
import { useTransferDrawer } from "../../transfer";
import { listingOptions, listingStatsOptions } from "../api/queries";
import {
  availabilityLabels,
  complianceLabels,
  listingFilterFields,
  listingSearch,
} from "../schemas/search";
import { DistrictField } from "./district-field";
import { ListingBatchActions } from "./listing-batch-actions";
import { useListingListActions } from "./use-listing-list-actions";

const route = getRouteApi("/admin/listings/");

export function ListingListPage(): ReactElement {
  const search = route.useSearch();
  const openTransfer = useTransferDrawer((state) => state.openDrawer);
  const navigate = route.useNavigate();
  const set = (patch: Partial<typeof search>) =>
    void navigate({ search: { ...search, page: 0, ...patch }, replace: true });
  const {
    q,
    cityCode,
    districtId,
    publishStatus,
    complianceStatus,
    availabilityStatus,
    page,
    size,
  } = search;

  const list = useQuery(
    listingOptions({
      q: q || null,
      cityCode: cityCode || null,
      districtId: districtId || null,
      publishStatus: publishStatus || null,
      complianceStatus: complianceStatus || null,
      availabilityStatus: availabilityStatus || null,
      page,
      size,
    }),
  );
  const stats = useQuery(listingStatsOptions(cityCode));
  const actions = useListingListActions(cityCode);
  const rows = list.data?.items ?? [];
  const resetKey = JSON.stringify([
    q,
    cityCode,
    districtId,
    publishStatus,
    complianceStatus,
    availabilityStatus,
    page,
    size,
  ]);
  const selection = useTableSelection({
    rows,
    getRowKey: (row) => row.id ?? "",
    resetKey,
  });
  const reset = () => void navigate({ search: listingSearch.parse({}) });

  return (
    <div className="grid min-w-0 gap-4">
      <header
        data-tour="listings-header"
        className="flex flex-wrap items-center justify-between gap-2"
      >
        <Typography.Title level={3} className="m-0!">
          车库档案
        </Typography.Title>
        <Space size="small" wrap>
          <CsvExportButton
            request={{
              path: "/api/v1/admin/listings/export",
              query: {
                cityCode: cityCode || null,
                districtId: districtId || null,
                publishStatus: publishStatus || null,
                complianceStatus: complianceStatus || null,
                availabilityStatus: availabilityStatus || null,
                q: q || null,
              },
              fallbackFilename: defaultCsvFilename("admin-listings"),
            }}
          />
          <Button
            className="touch-target"
            icon={<UploadOutlined aria-hidden="true" />}
            onClick={() => openTransfer({ tab: "import", importDataset: "catalog-bundle" })}
          >
            批量导入
          </Button>
          <Button
            type="primary"
            autoInsertSpace={false}
            icon={<PlusOutlined aria-hidden="true" />}
            onClick={() => void navigate({ to: "/admin/listings/new", search: { cityCode } })}
          >
            新建档案
          </Button>
        </Space>
      </header>
      {stats.isPending ? (
        <Skeleton active paragraph={{ rows: 1 }} />
      ) : stats.isError ? (
        <ProblemNotice error={stats.error} onRetry={() => void stats.refetch()} />
      ) : (
        stats.data && (
          <Row gutter={[12, 12]}>
            {(
              [
                ["全部档案", stats.data.totalListings],
                ["已发布", stats.data.publishedListings],
                ["待核验", stats.data.pendingComplianceListings],
                ["营业中", stats.data.openAvailabilityListings],
              ] as const
            ).map(([label, value]) => (
              <Col key={label} xs={12} sm={6}>
                <Card size="small">
                  <Statistic title={label} value={value} classNames={{ content: "tabular-nums" }} />
                </Card>
              </Col>
            ))}
          </Row>
        )
      )}
      <Card size="small" data-tour="listings-filters">
        <Row gutter={[12, 12]} align="bottom">
          <Col xs={24} sm={12} lg={6}>
            <CatalogCityField
              filter
              value={cityCode}
              onChange={(v) => set({ cityCode: v, districtId: "" })}
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <DistrictField
              filter
              cityCode={cityCode}
              value={districtId}
              onChange={(v) => set({ districtId: v })}
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <CatalogSelect
              label="发布状态"
              value={publishStatus}
              options={selectOptions(publishLabels, "全部状态")}
              onChange={(v) =>
                set({ publishStatus: listingFilterFields.shape.publishStatus.parse(v) })
              }
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <CatalogSelect
              label="核验状态"
              value={complianceStatus}
              options={selectOptions(complianceLabels, "全部状态")}
              onChange={(v) =>
                set({ complianceStatus: listingFilterFields.shape.complianceStatus.parse(v) })
              }
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <CatalogSelect
              label="营业状态"
              value={availabilityStatus}
              options={selectOptions(availabilityLabels, "全部状态")}
              onChange={(v) =>
                set({ availabilityStatus: listingFilterFields.shape.availabilityStatus.parse(v) })
              }
            />
          </Col>
          <Col xs={24} sm={12} lg={10}>
            <Form.Item
              layout="vertical"
              label="编号或花名"
              htmlFor="listing-search"
              className="mb-0!"
            >
              <Input.Search
                key={q}
                id="listing-search"
                defaultValue={q}
                allowClear
                placeholder="输入编号或花名"
                onSearch={(value) => {
                  const next = value.trim();
                  if (next !== q) set({ q: next });
                }}
                onBlur={(event) => {
                  const next = event.currentTarget.value.trim();
                  if (next !== q) set({ q: next });
                }}
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={24} lg={8} className="flex justify-start lg:justify-end">
            <Button autoInsertSpace={false} onClick={reset}>
              清空筛选
            </Button>
          </Col>
        </Row>
      </Card>
      {actions.notice}
      <ListingBatchActions key={selection.resetKey} cityCode={cityCode} selection={selection} />
      <DataTable
        rows={rows}
        rowKey={(r) => r.id ?? r.displayCode ?? ""}
        selection={{
          selectedKeys: selection.selectedKeys,
          onChange: selection.setSelectedKeys,
          getCheckboxProps: (r) => ({ disabled: !r.id }),
        }}
        loading={list.isPending}
        error={list.error}
        onRetry={() => void list.refetch()}
        onReset={reset}
        emptyText="没有符合条件的档案"
        pagination={{
          page,
          size,
          totalElements: list.data?.totalElements,
          revalidating: list.fetchStatus !== "idle",
          onChange: (nextPage, nextSize) => set({ page: nextPage, size: nextSize }),
        }}
        columns={[
          {
            header: "档案编号",
            cell: (r) =>
              r.id ? (
                <Link
                  className="font-mono text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
                  to="/admin/listings/$listingId"
                  params={{ listingId: r.id }}
                  search={{ cityCode: r.cityCode ?? cityCode }}
                >
                  {r.displayCode ?? r.id}
                </Link>
              ) : (
                r.displayCode
              ),
          },
          { header: "花名", cell: (r) => r.stageName },
          { header: "城市", cell: (r) => r.cityCode },
          { header: "地标", cell: (r) => r.landmark },
          {
            header: "发布状态",
            cell: (r) => <StatusBadge labels={publishLabels} value={r.publishStatus} />,
          },
          {
            header: "核验状态",
            cell: (r) => <StatusBadge labels={complianceLabels} value={r.complianceStatus} />,
          },
          {
            header: "营业状态",
            cell: (r) => <StatusBadge labels={availabilityLabels} value={r.availabilityStatus} />,
          },
          {
            header: "操作",
            cell: (r) => actions.renderActions(r),
          },
        ]}
      />
      {actions.dialog}
    </div>
  );
}

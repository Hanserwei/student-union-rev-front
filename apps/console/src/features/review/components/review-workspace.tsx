import { EnvironmentOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { Alert, Button, Card, Result, Select, Skeleton, Space, Typography } from "antd";
import type { ReactElement } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { citiesQuery } from "../api/review-client";
import { CityContext } from "./city-context";

const route = getRouteApi("/review");

export function ReviewWorkspace(): ReactElement {
  const cities = useQuery(citiesQuery);
  const { reviewCity } = route.useSearch();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();

  if (cities.isError)
    return <ProblemNotice error={cities.error} onRetry={() => void cities.refetch()} />;
  if (!cities.data)
    return (
      <div role="status" aria-label="正在加载审核站点">
        <Skeleton active paragraph={{ rows: 2 }} />
      </div>
    );

  const options = cities.data.flatMap((city) =>
    city.cityCode ? [{ value: city.cityCode, label: city.name ?? city.cityCode }] : [],
  );
  const current = reviewCity ? options.find((city) => city.value === reviewCity) : options[0];

  if (!options.length) {
    return (
      <Card>
        <Result
          icon={<EnvironmentOutlined aria-hidden="true" />}
          title={
            <Typography.Title level={4} className="m-0!">
              暂无获准审核的启用站点
            </Typography.Title>
          }
          subTitle="请联系管理员分配审核城市，授权后可刷新站点列表。"
          extra={
            <Button autoInsertSpace={false} onClick={() => void cities.refetch()}>
              刷新站点
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <div className="grid min-w-0 gap-4">
      <Card size="small" data-tour="review-city-bar">
        <Space wrap align="center" size="small">
          <EnvironmentOutlined aria-hidden="true" className="text-[var(--ant-color-primary)]" />
          <label htmlFor="review-city" className="text-sm font-medium">
            工作城市
          </label>
          <Select<string>
            id="review-city"
            className="min-w-40"
            placeholder="选择授权站点"
            options={options}
            {...(current?.value !== undefined ? { value: current.value } : {})}
            onChange={(nextCity) =>
              void navigate({
                to: path.startsWith("/review/reports") ? "/review/reports" : "/review/listings",
                search: { reviewCity: nextCity },
              })
            }
          />
        </Space>
      </Card>
      {current?.value ? (
        <CityContext.Provider key={current.value} value={current.value}>
          <Outlet />
        </CityContext.Provider>
      ) : (
        <Alert
          type="warning"
          showIcon
          title="当前账号没有此城市的审核授权，请选择有权限的工作城市。"
        />
      )}
    </div>
  );
}

import { ArrowLeftOutlined } from "@ant-design/icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Alert, Card, Divider, Grid, Skeleton, Space, Splitter, Tag, Typography } from "antd";
import { type ReactElement, useState } from "react";
import { ProblemNotice } from "../../../lib/problem-notice";
import { ReasonDialog } from "../../../lib/reason-dialog";
import { refreshAfterReview } from "../api/invalidate";
import { listingDetail } from "../api/listings";
import { reviewClient } from "../api/review-client";
import { useReviewCity } from "./city-context";
import { DecisionForm } from "./decision-form";
import { ListingFacts } from "./listing-facts";
import { MemberShots } from "./member-shots";
import { PublicGallery } from "./public-gallery";

const route = getRouteApi("/review/listings_/$listingId");

export function ListingDetailPage(): ReactElement {
  const { listingId } = route.useParams();
  const search = route.useSearch();
  const city = useReviewCity();
  const cache = useQueryClient();
  const screens = Grid.useBreakpoint();
  const detail = useQuery(listingDetail(city, listingId));
  const [reloaded, setReloaded] = useState(0);

  const refresh = () =>
    void detail.refetch().then((result) => {
      if (result.isSuccess) setReloaded((n) => n + 1);
    });

  const listing = detail.data;
  const resetKey = listing ? JSON.stringify([city, listingId, listing.version, reloaded]) : "";

  const leftPane = listing ? (
    <div className="grid min-w-0 gap-4">
      <Card size="small">
        <div className="grid gap-4">
          <PublicGallery items={listing.publicMedia ?? []} />
          <Divider className="my-0!" />
          <MemberShots city={city} listingId={listingId} media={listing.memberMedia ?? []} />
        </div>
      </Card>
      <ListingFacts listing={listing} />
    </div>
  ) : null;

  const rightPane = listing ? (
    <Card
      size="small"
      title="合规核验决定"
      extra={
        <Tag variant="filled" color="processing">
          资料版本 {listing.version}
        </Tag>
      }
    >
      {listing.complianceStatus === "VERIFIED" ? (
        <div className="grid gap-3">
          <Alert type="success" showIcon title="此档案已通过合规核验" />
          <div>
            <ReasonDialog
              title="撤销核验"
              description="撤销核验将立即同步下架公开档案。请说明此次撤销原因。"
              onRefresh={refresh}
              onConfirm={async (reason) => {
                await reviewClient(city).fetch.POST("/api/v1/review/listings/{listingId}/revoke", {
                  params: { path: { listingId } },
                  body: { reason, expectedVersion: listing.version },
                });
                await refreshAfterReview(cache, city, "listings");
              }}
            />
          </div>
        </div>
      ) : (
        <DecisionForm
          city={city}
          id={listingId}
          version={listing.version}
          kind="listings"
          onRefresh={refresh}
        />
      )}
    </Card>
  ) : null;

  return (
    <section className="grid min-w-0 gap-4">
      <div>
        <Space size="small">
          <Link
            to="/review/listings"
            search={{ ...search, reviewCity: city }}
            className="inline-flex items-center gap-1.5 text-sm text-[var(--ant-color-link)] hover:text-[var(--ant-color-link-hover)]"
          >
            <ArrowLeftOutlined aria-hidden="true" />
            返回档案审核队列
          </Link>
        </Space>
      </div>
      <Typography.Title level={3} className="m-0!">
        档案合规核验{listing?.displayCode && ` · ${listing.displayCode}`}
      </Typography.Title>
      {detail.isError ? (
        <ProblemNotice error={detail.error} onRetry={refresh} />
      ) : !listing ? (
        <Card>
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      ) : screens.lg ? (
        <Splitter key={resetKey} className="items-start">
          <Splitter.Panel defaultSize="62%" min="40%" max="75%">
            <div className="min-w-0 pr-3">{leftPane}</div>
          </Splitter.Panel>
          <Splitter.Panel min={300}>
            <div className="min-w-0 pl-3">{rightPane}</div>
          </Splitter.Panel>
        </Splitter>
      ) : (
        <div key={resetKey} className="grid min-w-0 gap-4">
          {leftPane}
          {rightPane}
        </div>
      )}
    </section>
  );
}

import { Badge, Card, Skeleton } from "@student-union/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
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
  const { listingId } = route.useParams(),
    search = route.useSearch();
  const city = useReviewCity(),
    cache = useQueryClient();
  const detail = useQuery(listingDetail(city, listingId));
  const [reloaded, setReloaded] = useState(0);
  const refresh = () =>
    void detail.refetch().then((result) => {
      if (result.isSuccess) setReloaded((n) => n + 1);
    });
  const listing = detail.data;
  return (
    <section className="grid min-w-0 gap-4">
      <Link
        to="/review/listings"
        search={{ ...search, reviewCity: city }}
        className="justify-self-start text-sm text-primary"
      >
        ← 返回档案审核队列
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">
        档案合规核验{listing?.displayCode && ` · ${listing.displayCode}`}
      </h1>
      {detail.isError ? (
        <ProblemNotice error={detail.error} onRetry={refresh} />
      ) : !listing ? (
        <Skeleton className="h-80" />
      ) : (
        <div
          key={JSON.stringify([city, listingId, listing.version, reloaded])}
          className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(17rem,1fr)]"
        >
          <div className="grid min-w-0 gap-3">
            <Card className="grid gap-5">
              <PublicGallery items={listing.publicMedia ?? []} />
              <MemberShots city={city} listingId={listingId} media={listing.memberMedia ?? []} />
            </Card>
            <ListingFacts listing={listing} />
          </div>
          <Card className="grid min-w-0 gap-4 border-primary/20 bg-surface-elevated">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
              <h2 className="font-semibold tracking-tight">合规核验决定</h2>
              <Badge variant="info">资料版本 {listing.version}</Badge>
            </header>
            {listing.complianceStatus === "VERIFIED" ? (
              <>
                <p className="text-sm text-success">此档案已通过合规核验</p>
                <ReasonDialog
                  title="撤销核验"
                  description="撤销核验将立即同步下架公开档案。请说明此次撤销原因。"
                  onRefresh={refresh}
                  onConfirm={async (reason) => {
                    await reviewClient(city).fetch.POST(
                      "/api/v1/review/listings/{listingId}/revoke",
                      {
                        params: { path: { listingId } },
                        body: { reason, expectedVersion: listing.version },
                      },
                    );
                    await refreshAfterReview(cache, city, "listings");
                  }}
                />
              </>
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
        </div>
      )}
    </section>
  );
}

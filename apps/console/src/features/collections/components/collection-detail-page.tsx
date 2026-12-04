import { Skeleton } from "@student-union/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { type ReactElement, useState } from "react";
import { publishLabels } from "../../../lib/catalog-search";
import { ProblemNotice } from "../../../lib/problem-notice";
import { collectionDetailOptions, collectionKey } from "../api/collections";
import { CollectionEditor } from "./collection-editor";

const route = getRouteApi("/admin/collections/$collectionId");
export function CollectionDetailPage(): ReactElement {
  const { collectionId } = route.useParams(),
    { cityCode } = route.useSearch(),
    client = useQueryClient();
  const options = collectionDetailOptions(collectionId);
  const query = useQuery(options);
  const [revision, setRevision] = useState(0);
  const refresh = async () => {
    if ((await query.refetch()).isSuccess) setRevision((n) => n + 1);
  };
  if (query.isPending) return <Skeleton className="h-64" />;
  if (query.isError) return <ProblemNotice error={query.error} onRetry={() => void refresh()} />;
  return (
    <div className="grid gap-4">
      <header>
        <h1 className="text-xl font-semibold">{query.data.title ?? "编辑专区"}</h1>
        <p className="text-sm text-muted-foreground tabular-nums">
          {query.data.publishStatus && publishLabels[query.data.publishStatus]} · 版本{" "}
          {query.data.version}
        </p>
      </header>
      <CollectionEditor
        key={`${collectionId}-${revision}`}
        detail={query.data}
        cityCode={cityCode}
        onRefresh={() => void refresh()}
        onSaved={async (d) => {
          await client.cancelQueries({ queryKey: options.queryKey });
          client.setQueryData(options.queryKey, (old) => (old ? { ...d, id: collectionId } : old));
          setRevision((n) => n + 1);
          await client.invalidateQueries({ queryKey: [...collectionKey, "queue"] });
        }}
      />
    </div>
  );
}

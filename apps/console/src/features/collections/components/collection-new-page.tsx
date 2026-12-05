import { useQueryClient } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { Typography } from "antd";
import type { ReactElement } from "react";
import { collectionKey } from "../api/collections";
import { CollectionEditor } from "./collection-editor";

const route = getRouteApi("/admin/collections/new");

export function CollectionNewPage(): ReactElement {
  const { cityCode } = route.useSearch();
  const navigate = useNavigate();
  const client = useQueryClient();
  return (
    <div className="grid gap-4">
      <Typography.Title level={3} className="m-0!">
        新建专区
      </Typography.Title>
      <CollectionEditor
        cityCode={cityCode}
        onSaved={async (d) => {
          await client.invalidateQueries({ queryKey: collectionKey });
          if (d.id) {
            await navigate({
              to: "/admin/collections/$collectionId",
              params: { collectionId: d.id },
              search: { cityCode: d.cityCode ?? cityCode },
            });
          } else {
            await navigate({ to: "/admin/collections", search: { cityCode } });
          }
        }}
      />
    </div>
  );
}

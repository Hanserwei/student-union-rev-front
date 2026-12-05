import { useQueryClient } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { Typography } from "antd";
import type { ReactElement } from "react";
import { listingKey } from "../api/queries";
import { ListingEditor } from "./listing-editor";

const route = getRouteApi("/admin/listings/new");

export function ListingNewPage(): ReactElement {
  const { cityCode } = route.useSearch();
  const client = useQueryClient();
  const navigate = useNavigate();
  return (
    <div className="grid gap-4">
      <Typography.Title level={3} className="m-0!">
        新建车库档案
      </Typography.Title>
      <ListingEditor
        cityCode={cityCode}
        onSaved={async (result, city) => {
          await client.invalidateQueries({ queryKey: listingKey });
          if (result.id) {
            await navigate({
              to: "/admin/listings/$listingId",
              params: { listingId: result.id },
              search: { cityCode: city },
            });
          } else {
            await navigate({ to: "/admin/listings", search: { cityCode: city } });
          }
        }}
      />
    </div>
  );
}

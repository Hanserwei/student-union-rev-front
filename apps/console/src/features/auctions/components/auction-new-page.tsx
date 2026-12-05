import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Typography } from "antd";
import type { ReactElement } from "react";
import { createAuction } from "../api/mutations";
import { auctionKey } from "../api/queries";
import { auctionFields } from "../schemas/editor";
import { AuctionEditor } from "./auction-editor";

export function AuctionNewPage(): ReactElement {
  const navigate = useNavigate();
  const cache = useQueryClient();

  return (
    <section className="grid gap-4">
      <Typography.Title level={3} className="m-0!">
        新建竞拍场次
      </Typography.Title>
      <AuctionEditor
        onSave={async (value) => {
          const auctionId = await createAuction({
            ...auctionFields(value),
            initialStatus: value.initialStatus,
          });
          await cache.invalidateQueries({ queryKey: auctionKey });
          await navigate({ to: "/admin/auctions/$auctionId", params: { auctionId } });
        }}
      />
    </section>
  );
}

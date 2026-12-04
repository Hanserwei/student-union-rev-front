import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { createAuction } from "../api/mutations";
import { auctionKey } from "../api/queries";
import { auctionFields } from "../schemas/editor";
import { AuctionEditor } from "./auction-editor";
export function AuctionNewPage(): ReactElement {
  const navigate = useNavigate(),
    cache = useQueryClient();
  return (
    <section className="grid gap-4">
      <h1 className="text-xl font-semibold">新建竞拍场次</h1>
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

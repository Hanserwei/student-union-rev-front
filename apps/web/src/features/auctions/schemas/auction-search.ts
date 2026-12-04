import type { paths } from "@student-union/api-client";
import { z } from "zod";
import { pagingSchema } from "../../../lib/paging";

type LobbyTab = NonNullable<
  NonNullable<paths["/api/v1/auctions"]["get"]["parameters"]["query"]>["tab"]
>;
type MyTab = NonNullable<
  NonNullable<paths["/api/v1/me/auctions"]["get"]["parameters"]["query"]>["tab"]
>;

export const lobbyTabs = {
  ACTIVE: "进行中",
  ENDED: "已结束",
  ALL: "全部",
} as const satisfies Record<LobbyTab, string>;
export const myAuctionTabs = {
  ALL: "全部",
  BIDDING: "竞价中",
  WON: "已中标",
  LOST: "未中标",
} as const satisfies Record<MyTab, string>;
export const lobbySearch = pagingSchema.and(
  z.object({ tab: z.enum(["ACTIVE", "ENDED", "ALL"]).default("ACTIVE").catch("ACTIVE") }),
);
export const myAuctionSearch = pagingSchema.and(
  z.object({ tab: z.enum(["ALL", "BIDDING", "WON", "LOST"]).default("ALL").catch("ALL") }),
);
export type LobbySearch = z.output<typeof lobbySearch>;
export type MyAuctionSearch = z.output<typeof myAuctionSearch>;

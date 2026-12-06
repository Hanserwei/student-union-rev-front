import { expect, it } from "vitest";
import { auctionDeleteBlockReason } from "../src/features/auctions/api/mutations";

it("已上架且有出价的场次提示保留出价记录", () => {
  expect(auctionDeleteBlockReason("ACTIVE", 2)).toBe("已有 2 次出价记录，不可删除");
});

it("零出价的已上架场次提示先取消", () => {
  expect(auctionDeleteBlockReason("ACTIVE", 0)).toBe("已上架场次不可删除，请先取消后再删除");
});

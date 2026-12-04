import { useCityCode } from "../../../lib/city";
import { useMemberKey } from "../../../lib/member-api";

export interface AuctionScope {
  owner: string | undefined;
  city: string | undefined;
}

export function useAuctionScope(): AuctionScope {
  return { owner: useMemberKey(), city: useCityCode() };
}

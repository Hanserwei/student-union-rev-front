import { useQuery } from "@tanstack/react-query";
import { memberKey, meQueryOptions } from "../api/session";
import { favoriteStatusOptions } from "./queries";

interface FavoriteStatus {
  owner: string | undefined;
  saved: ReadonlySet<string>;
  ready: boolean;
  error: Error | null;
  retry: () => void;
}

export function useFavoriteStatus(
  city: string | undefined,
  ids: readonly (string | undefined)[],
): FavoriteStatus {
  const session = useQuery(meQueryOptions());
  const owner = memberKey(session.data);
  const status = useQuery(favoriteStatusOptions(owner, city, ids));
  return {
    owner,
    saved: new Set(status.data),
    ready: session.isSuccess && (session.data === null || status.isSuccess),
    error: session.error ?? status.error,
    retry: () => {
      if (session.error) void session.refetch();
      else void status.refetch();
    },
  };
}

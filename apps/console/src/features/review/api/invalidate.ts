import type { QueryClient } from "@tanstack/react-query";

export async function refreshAfterReview(
  cache: QueryClient,
  city: string,
  kind: "listings" | "reports",
): Promise<void> {
  await Promise.all([
    cache.invalidateQueries({ queryKey: ["console", "review", city, kind] }),
    cache.invalidateQueries({ queryKey: ["console", "admin", kind] }),
  ]);
}

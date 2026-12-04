import type { QueryClient } from "@tanstack/react-query";

export async function refreshOperations(cache: QueryClient, key: readonly string[]): Promise<void> {
  await Promise.all([
    cache.invalidateQueries({ queryKey: key }),
    cache.invalidateQueries({ queryKey: ["console", "admin", "audit-logs"] }),
  ]);
}

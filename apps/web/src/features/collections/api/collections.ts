import type { components } from "@student-union/api-client";
import type { UseQueryOptions } from "@tanstack/react-query";
import { publicQuery } from "../../../lib/public-api";

type Schemas = components["schemas"];

export function collectionsOptions(
  city: string | undefined,
): UseQueryOptions<Schemas["CollectionCard"][]> {
  return publicQuery(city, ["collections"], (client, signal) =>
    client.GET("/api/v1/public/collections", { signal }),
  );
}

export function collectionOptions(
  city: string | undefined,
  slug: string,
  size: number,
): UseQueryOptions<Schemas["CollectionDetail"]> {
  return publicQuery(city, ["collection", slug, size], (client, signal) =>
    client.GET("/api/v1/public/collections/{slug}", {
      params: { path: { slug }, query: { page: 0, size } },
      signal,
    }),
  );
}

export function collectionListingsOptions(
  city: string | undefined,
  slug: string,
  page: number,
  size: number,
): UseQueryOptions<Schemas["PageResultListingCardResponse"]> {
  return publicQuery(city, ["collection-listings", slug, page, size], (client, signal) =>
    client.GET("/api/v1/public/collections/{slug}/listings", {
      params: { path: { slug }, query: { page, size } },
      signal,
    }),
  );
}

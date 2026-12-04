import type { components } from "@student-union/api-client";
import type { UseQueryOptions } from "@tanstack/react-query";
import { DICTIONARY_STALE_TIME, publicQuery } from "../../../lib/public-api";
import type { GarageSearch, SearchParams } from "../schemas/browse";

type Schema = components["schemas"];

export function filtersOptions(
  city: string | undefined,
): UseQueryOptions<Schema["ListingFiltersResponse"]> {
  return publicQuery(
    city,
    ["listing-filters"],
    (client, signal) => client.GET("/api/v1/public/listings/filters", { signal }),
    DICTIONARY_STALE_TIME,
  );
}

export function listingsOptions(
  city: string | undefined,
  search: GarageSearch,
): UseQueryOptions<Schema["PageResultListingCardResponse"]> {
  const { sort, page, size, availability, districtId, quickTagCode, tagIds } = search;
  const query = {
    sort,
    page,
    size,
    ...(availability && { availability }),
    ...(districtId && { districtId }),
    ...(quickTagCode && { quickTagCode }),
    ...(tagIds?.length && { tagIds }),
  };
  return publicQuery(city, ["listings", query], (client, signal) =>
    client.GET("/api/v1/public/listings", { params: { query }, signal }),
  );
}

export function suggestOptions(
  city: string | undefined,
  q: string,
): UseQueryOptions<Schema["ListingSuggestion"][]> {
  return publicQuery(city, ["listing-suggest", q], (client, signal) =>
    client.GET("/api/v1/public/listings/suggest", { params: { query: { q } }, signal }),
  );
}

export function resultsOptions(
  city: string | undefined,
  { q, page, size }: SearchParams,
): UseQueryOptions<Schema["ListingSearchResponse"]> {
  return publicQuery(city, ["listing-search", q, page, size], (client, signal) =>
    client.GET("/api/v1/public/listings/search", {
      params: { query: { q: q ?? "", page, size } },
      signal,
    }),
  );
}

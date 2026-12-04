import type { components } from "@student-union/api-client";
import type { UseQueryOptions } from "@tanstack/react-query";
import { DICTIONARY_STALE_TIME, publicQuery } from "../../../lib/public-api";
import type { categoryLabels } from "../schemas/discover";

type Schemas = components["schemas"];

export function announcementsOptions(
  city: string | undefined,
  page: number,
  size: number,
): UseQueryOptions<Schemas["PageResultAnnouncementCard"]> {
  return publicQuery(city, ["announcements", page, size], (client, signal) =>
    client.GET("/api/v1/public/announcements", { params: { query: { page, size } }, signal }),
  );
}
export function announcementOptions(
  city: string | undefined,
  id: string,
): UseQueryOptions<Schemas["AnnouncementDetail"]> {
  return publicQuery(city, ["announcement", id], (client, signal) =>
    client.GET("/api/v1/public/announcements/{id}", { params: { path: { id } }, signal }),
  );
}
export function entertainmentsOptions(
  city: string | undefined,
  category: keyof typeof categoryLabels,
  page: number,
  size: number,
): UseQueryOptions<Schemas["EntertainmentChannel"]> {
  return publicQuery(city, ["entertainments", category, page, size], (client, signal) =>
    client.GET("/api/v1/public/entertainments", {
      params: { query: { page, size, category } },
      signal,
    }),
  );
}
export function entertainmentOptions(
  city: string | undefined,
  id: string,
): UseQueryOptions<Schemas["EntertainmentDetail"]> {
  return publicQuery(city, ["entertainment", id], (client, signal) =>
    client.GET("/api/v1/public/entertainments/{id}", { params: { path: { id } }, signal }),
  );
}
export function faqOptions(
  city: string | undefined,
  q: string,
): UseQueryOptions<Schemas["FaqView"][]> {
  return publicQuery(
    city,
    ["faqs", q],
    (client, signal) =>
      client.GET("/api/v1/public/faqs", { params: { query: q ? { q } : {} }, signal }),
    DICTIONARY_STALE_TIME,
  );
}

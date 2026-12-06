import type { components } from "@student-union/api-client";
import { adminClient } from "../../../lib/clients";

type Schema = components["schemas"];
export async function saveListing(
  body: Schema["ListingDraftRequest"],
  listing?: { id: string; version: number },
): Promise<Schema["ListingChangeResult"]> {
  const { displayCode, ...revision } = body;
  const query = { cityCode: body.cityCode };
  const result = listing
    ? await adminClient.fetch.PUT("/api/v1/admin/listings/{listingId}", {
        params: { path: { listingId: listing.id }, query },
        body: { ...revision, expectedVersion: listing.version },
      })
    : await adminClient.fetch.POST("/api/v1/admin/listings", {
        params: { query },
        body: { ...revision, displayCode },
      });
  if (!result.data) throw new Error("未收到保存回执，请刷新档案。");
  return result.data;
}
type Action =
  | { type: "publish" }
  | { type: "unpublish"; reason: string }
  | { type: "alias-add" | "alias-delete" | "rename"; code: string }
  | { type: "availability"; status: Schema["ListingAvailabilityRequest"]["availabilityStatus"] };
export async function changeListing(
  listingId: string,
  cityCode: string,
  expectedVersion: number,
  action: Action,
): Promise<Schema["ListingChangeResult"]> {
  const params = { path: { listingId }, query: { cityCode } };
  const body = { cityCode, expectedVersion };
  const api = adminClient.fetch;
  let response: { data?: Schema["ListingChangeResult"] };
  switch (action.type) {
    case "publish":
      response = await api.POST("/api/v1/admin/listings/{listingId}/publish", { params, body });
      break;
    case "unpublish":
      response = await api.POST("/api/v1/admin/listings/{listingId}/unpublish", {
        params,
        body: { ...body, reason: action.reason },
      });
      break;
    case "availability":
      response = await api.PATCH("/api/v1/admin/listings/{listingId}/availability", {
        params,
        body: { ...body, availabilityStatus: action.status },
      });
      break;
    case "rename":
      response = await api.POST("/api/v1/admin/listings/{listingId}/rename", {
        params,
        body: { ...body, newDisplayCode: action.code },
      });
      break;
    case "alias-add":
      response = await api.POST("/api/v1/admin/listings/{listingId}/aliases", {
        params,
        body: { ...body, aliasCode: action.code },
      });
      break;
    case "alias-delete":
      response = await api.DELETE("/api/v1/admin/listings/{listingId}/aliases/{aliasCode}", {
        params: { path: { listingId, aliasCode: action.code }, query: body },
      });
      break;
  }
  if (!response.data) throw new Error("未收到操作回执，请刷新档案。");
  return response.data;
}
export async function deleteListing(
  listingId: string,
  cityCode: string,
  expectedVersion: number,
  reason: string,
): Promise<void> {
  await adminClient.fetch.DELETE("/api/v1/admin/listings/{listingId}", {
    params: { path: { listingId }, query: { cityCode } },
    body: { cityCode, expectedVersion, reason },
  });
}

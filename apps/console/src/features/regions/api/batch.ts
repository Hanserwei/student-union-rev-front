import type { components } from "@student-union/api-client";
import { adminClient } from "../../../lib/clients";
import type { City, District } from "./regions";

type BatchOperationResult = components["schemas"]["BatchOperationResult"];
type CityBatchTarget = components["schemas"]["CityBatchTarget"];
type VersionedTargetUUID = components["schemas"]["VersionedTargetUUID"];
export type DistrictBatchCreateItem = components["schemas"]["DistrictBatchCreateItem"];

function toCityTargets(cities: readonly City[]): CityBatchTarget[] {
  const targets: CityBatchTarget[] = [];
  for (const city of cities) {
    if (city.code) targets.push({ code: city.code, expectedVersion: city.version });
  }
  if (targets.length === 0) throw new Error("未找到可操作的城市代码，请刷新列表。");
  return targets;
}

function toDistrictTargets(districts: readonly District[]): VersionedTargetUUID[] {
  const targets: VersionedTargetUUID[] = [];
  for (const district of districts) {
    if (district.id) targets.push({ id: district.id, expectedVersion: district.version });
  }
  if (targets.length === 0) throw new Error("未找到可操作的行政区编号，请刷新列表。");
  return targets;
}

function requireResult(data: BatchOperationResult | undefined): BatchOperationResult {
  if (!data) throw new Error("未收到批量操作结果，请刷新列表。");
  return data;
}

/** 批量启用或停用城市站点（以 `code` 与 `expectedVersion` 作为目标标识）。 */
export async function batchCityStatus(
  cities: readonly City[],
  enabled: boolean,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/regions/cities/batch-status", {
    body: {
      enabled,
      items: toCityTargets(cities),
    },
  });
  return requireResult(data);
}

/** 批量删除城市站点，需附带 1–500 字操作理由。 */
export async function batchDeleteCities(
  cities: readonly City[],
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST("/api/v1/admin/regions/cities/batch-delete", {
    body: {
      items: toCityTargets(cities),
      reason,
    },
  });
  return requireResult(data);
}

/** 在指定城市下批量新增行政区（最多 50 条）。 */
export async function batchCreateDistricts(
  cityCode: string,
  items: DistrictBatchCreateItem[],
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST(
    "/api/v1/admin/regions/cities/{cityCode}/districts/batch-create",
    {
      params: { path: { cityCode } },
      body: { items },
    },
  );
  return requireResult(data);
}

/** 批量启用或停用指定城市下的行政区。 */
export async function batchDistrictStatus(
  cityCode: string,
  districts: readonly District[],
  enabled: boolean,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST(
    "/api/v1/admin/regions/cities/{cityCode}/districts/batch-status",
    {
      params: { path: { cityCode } },
      body: {
        enabled,
        items: toDistrictTargets(districts),
      },
    },
  );
  return requireResult(data);
}

/** 批量删除指定城市下的行政区，需附带 1–500 字操作理由。 */
export async function batchDeleteDistricts(
  cityCode: string,
  districts: readonly District[],
  reason: string,
): Promise<BatchOperationResult> {
  const { data } = await adminClient.fetch.POST(
    "/api/v1/admin/regions/cities/{cityCode}/districts/batch-delete",
    {
      params: { path: { cityCode } },
      body: {
        items: toDistrictTargets(districts),
        reason,
      },
    },
  );
  return requireResult(data);
}

import type { components } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { catalogKeys } from "../../../lib/catalog-keys";
import { adminClient } from "../../../lib/clients";

export type City = components["schemas"]["AdminCity"];
export type District = components["schemas"]["AdminDistrict"];
export const regionsKey = catalogKeys.regions;

export function cityOptions(cityCode?: string) {
  return queryOptions({
    queryKey: [...regionsKey, "cities", cityCode ?? null],
    queryFn: async ({ signal }): Promise<City[]> => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/regions/cities", {
        signal,
        params: { query: cityCode ? { cityCode } : {} },
      });
      return data ?? [];
    },
  });
}
export function districtOptions(cityCode: string) {
  return queryOptions({
    queryKey: [...regionsKey, "districts", cityCode],
    enabled: Boolean(cityCode),
    queryFn: async ({ signal }): Promise<District[]> => {
      const { data } = await adminClient.fetch.GET(
        "/api/v1/admin/regions/cities/{cityCode}/districts",
        { signal, params: { path: { cityCode } } },
      );
      return data ?? [];
    },
  });
}
export const regionStatsOptions = queryOptions({
  queryKey: [...regionsKey, "stats"],
  queryFn: async ({ signal }) => {
    const { data } = await adminClient.fetch.GET("/api/v1/admin/regions/stats", { signal });
    if (!data) throw new Error("未收到地区统计数据。");
    return data;
  },
});

export async function saveCity(
  body: Omit<components["schemas"]["CityCreation"], "sortOrder">,
  city?: City,
): Promise<void> {
  if (!city) {
    await adminClient.fetch.POST("/api/v1/admin/regions/cities", { body });
    return;
  }
  if (!city.code) throw new Error("站点缺少城市代码。");
  const { name, siteDomain, supportContactUrl } = body;
  await adminClient.fetch.PUT("/api/v1/admin/regions/cities/{cityCode}", {
    params: { path: { cityCode: city.code } },
    body: {
      name,
      siteDomain,
      supportContactUrl: supportContactUrl ?? null,
      expectedVersion: city.version,
    },
  });
}
export async function reorderCities(
  items: components["schemas"]["CityOrderItem"][],
): Promise<void> {
  await adminClient.fetch.PATCH("/api/v1/admin/regions/cities/order", {
    body: { items },
  });
}
export async function changeCityStatus(city: City, reason: string): Promise<void> {
  if (!city.code) throw new Error("站点缺少城市代码。");
  await adminClient.fetch.PATCH("/api/v1/admin/regions/cities/{cityCode}/status", {
    params: { path: { cityCode: city.code } },
    body: { enabled: !city.enabled, expectedVersion: city.version, reason },
  });
}
export async function deleteCity(city: City, reason: string): Promise<void> {
  if (!city.code) throw new Error("站点缺少城市代码。");
  await adminClient.fetch.DELETE("/api/v1/admin/regions/cities/{cityCode}", {
    params: { path: { cityCode: city.code } },
    body: { expectedVersion: city.version, reason },
  });
}
export async function saveDistrict(
  cityCode: string,
  body: Omit<components["schemas"]["DistrictCreation"], "sortOrder">,
  district?: District,
): Promise<void> {
  if (!district) {
    await adminClient.fetch.POST("/api/v1/admin/regions/cities/{cityCode}/districts", {
      params: { path: { cityCode } },
      body,
    });
    return;
  }
  const { name, enabled } = body;
  await reviseDistrict(cityCode, district, { name, enabled });
}
export async function reorderDistricts(
  cityCode: string,
  items: components["schemas"]["OrderItem"][],
): Promise<void> {
  await adminClient.fetch.PATCH("/api/v1/admin/regions/cities/{cityCode}/districts/order", {
    params: { path: { cityCode } },
    body: { items },
  });
}

async function reviseDistrict(
  cityCode: string,
  district: District,
  fields: Omit<components["schemas"]["DistrictRevision"], "expectedVersion" | "sortOrder">,
): Promise<void> {
  if (!district.id) throw new Error("行政区缺少标识。");
  await adminClient.fetch.PUT("/api/v1/admin/regions/cities/{cityCode}/districts/{districtId}", {
    params: { path: { cityCode, districtId: district.id } },
    body: { ...fields, expectedVersion: district.version },
  });
}
/**
 * 直接翻转行政区启用状态，复用更新端点并提交读取时的乐观锁版本（省略 sortOrder 以保留原排序）。
 */
export async function toggleDistrictStatus(cityCode: string, district: District): Promise<void> {
  if (!district.name) throw new Error("行政区缺少名称。");
  await reviseDistrict(cityCode, district, {
    name: district.name,
    enabled: !district.enabled,
  });
}
export async function deleteDistrict(
  cityCode: string,
  district: District,
  reason: string,
): Promise<void> {
  if (!district.id) throw new Error("行政区缺少标识。");
  await adminClient.fetch.DELETE("/api/v1/admin/regions/cities/{cityCode}/districts/{districtId}", {
    params: { path: { cityCode, districtId: district.id } },
    body: { expectedVersion: district.version, reason },
  });
}

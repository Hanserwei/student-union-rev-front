import type { components } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";
import { adminClient } from "../../../lib/clients";
import { loadReorderPages } from "../../../lib/load-reorder-pages";
import { utcIso } from "../../../lib/utc-input";
import type { ActivityForm, TaskForm } from "../schemas/config";
import type { ActivitySearch, RankingSearch } from "../schemas/search";

type Schema = components["schemas"];
export type Activity = Schema["AdminActivity"];
export type Task = Schema["AdminTask"];
export type Badge = Schema["AdminBadge"];
export const configKey = ["console", "admin", "incentives"] as const;
function requiredData<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("未收到激励运营数据，请重新加载。");
  return value;
}
export function activitiesOptions(search: ActivitySearch) {
  return queryOptions({
    queryKey: [...configKey, "activities", search],
    queryFn: async ({ signal }) =>
      requiredData(
        (
          await adminClient.fetch.GET("/api/v1/admin/incentives/activities", {
            signal,
            params: { query: { ...search, publishStatus: search.publishStatus || null } },
          })
        ).data,
      ),
  });
}

export const allActivitiesOptions = queryOptions({
  queryKey: [...configKey, "activities", "reorder"],
  queryFn: ({ signal }) =>
    loadReorderPages(async (page, size) => {
      const { data } = await adminClient.fetch.GET("/api/v1/admin/incentives/activities", {
        signal,
        params: { query: { publishStatus: null, page, size } },
      });
      return data;
    }),
});
export async function reorderActivities(items: Schema["OrderItem"][]): Promise<void> {
  await adminClient.fetch.PATCH("/api/v1/admin/incentives/activities/order", {
    body: { items },
  });
}
export function activityOptions(id: string) {
  return queryOptions({
    queryKey: [...configKey, "activity", id],
    enabled: Boolean(id),
    queryFn: async ({ signal }) =>
      requiredData(
        (
          await adminClient.fetch.GET("/api/v1/admin/incentives/activities/{id}", {
            params: { path: { id } },
            signal,
          })
        ).data,
      ),
  });
}
export async function saveActivity(
  value: ActivityForm,
  snapshot?: { id: string; version: number },
): Promise<void> {
  const body = {
    ...value,
    title: value.title.trim(),
    summary: value.summary.trim(),
    coverUrl: value.coverUrl || null,
    startsAt: utcIso(value.startsAt),
    endsAt: utcIso(value.endsAt),
  };
  if (snapshot) {
    await adminClient.fetch.PUT("/api/v1/admin/incentives/activities/{id}", {
      params: { path: { id: snapshot.id } },
      body: { ...body, expectedVersion: snapshot.version },
    });
  } else {
    await adminClient.fetch.POST("/api/v1/admin/incentives/activities", { body });
  }
}
export async function publishActivity(
  id: string,
  expectedVersion: number,
  action: "publish" | "archive",
): Promise<void> {
  await adminClient.fetch.POST(`/api/v1/admin/incentives/activities/{id}/${action}`, {
    params: { path: { id } },
    body: { expectedVersion },
  });
}
export async function deleteActivity(
  id: string,
  expectedVersion: number,
  reason: string,
): Promise<void> {
  await adminClient.fetch.DELETE("/api/v1/admin/incentives/activities/{id}", {
    params: { path: { id } },
    body: { expectedVersion, reason },
  });
}
export const tasksOptions = queryOptions({
  queryKey: [...configKey, "tasks"],
  queryFn: async ({ signal }) =>
    requiredData((await adminClient.fetch.GET("/api/v1/admin/incentives/tasks", { signal })).data),
});
export function taskOptions(id: string) {
  return queryOptions({
    queryKey: [...configKey, "task", id],
    queryFn: async ({ signal }) =>
      requiredData(
        (
          await adminClient.fetch.GET("/api/v1/admin/incentives/tasks/{id}", {
            signal,
            params: { path: { id } },
          })
        ).data,
      ),
  });
}
export async function saveTask(
  value: TaskForm,
  snapshot?: { id: string; version: number },
): Promise<void> {
  const body = {
    ...value,
    code: value.code.trim(),
    title: value.title.trim(),
    description: value.description.trim(),
    targetValue: Number(value.targetValue),
    rewardPoints: Number(value.rewardPoints),
    rewardReputation: Number(value.rewardReputation),
  };
  if (snapshot) {
    await adminClient.fetch.PUT("/api/v1/admin/incentives/tasks/{id}", {
      params: { path: { id: snapshot.id } },
      body: { ...body, expectedVersion: snapshot.version },
    });
  } else {
    await adminClient.fetch.POST("/api/v1/admin/incentives/tasks", { body });
  }
}
export async function reorderTasks(items: Schema["OrderItem"][]): Promise<void> {
  await adminClient.fetch.PATCH("/api/v1/admin/incentives/tasks/order", {
    body: { items },
  });
}
export async function setTaskStatus(
  id: string,
  expectedVersion: number,
  enabled: boolean,
): Promise<void> {
  await adminClient.fetch.PATCH("/api/v1/admin/incentives/tasks/{id}/status", {
    params: { path: { id } },
    body: { expectedVersion, enabled },
  });
}
export async function deleteTask(
  id: string,
  expectedVersion: number,
  reason: string,
): Promise<void> {
  await adminClient.fetch.DELETE("/api/v1/admin/incentives/tasks/{id}", {
    params: { path: { id } },
    body: { expectedVersion, reason },
  });
}
export async function syncProgress(
  taskId: string,
  userId: string,
  observed: number,
): Promise<void> {
  await adminClient.fetch.PUT("/api/v1/admin/incentives/tasks/{taskId}/members/{userId}/progress", {
    params: { path: { taskId, userId } },
    body: { observed },
  });
}
export const badgesOptions = queryOptions({
  queryKey: [...configKey, "badges"],
  queryFn: async ({ signal }) =>
    requiredData(
      (await adminClient.fetch.GET("/api/v1/admin/incentives/badges", { signal })).data,
    ).toSorted((a, b) => a.tierLevel - b.tierLevel),
});
export async function reviseBadge(
  code: string,
  body: Schema["BadgeSettingsRequest"],
): Promise<void> {
  await adminClient.fetch.PUT("/api/v1/admin/incentives/badges/{code}", {
    params: { path: { code } },
    body,
  });
}
export function rankingOptions({ statDate, q, page, size }: RankingSearch) {
  return queryOptions({
    queryKey: [...configKey, "ranking", statDate, q ?? null, page, size],
    queryFn: async ({ signal }) =>
      requiredData(
        (
          await adminClient.fetch.GET("/api/v1/admin/incentives/rankings/{statDate}", {
            params: { path: { statDate }, query: { q: q ?? null, page, size } },
            signal,
          })
        ).data,
      ),
  });
}
export async function settleRanking(statDate: string): Promise<Schema["RankingSettlement"]> {
  return requiredData(
    (
      await adminClient.fetch.POST("/api/v1/admin/incentives/rankings/{statDate}/settle", {
        params: { path: { statDate } },
      })
    ).data,
  );
}
export async function recordSample(body: Schema["SpeechSampleRequest"]): Promise<void> {
  await adminClient.fetch.PUT("/api/v1/admin/incentives/speech-samples", { body });
}

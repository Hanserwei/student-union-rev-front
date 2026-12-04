import { createReviewClient } from "@student-union/api-client";
import { queryOptions } from "@tanstack/react-query";

export function reviewClient(reviewCity?: string): ReturnType<typeof createReviewClient> {
  // 将城市绑定到这次请求，切站时旧查询与正在提交的决定始终使用原队列的城市。
  return createReviewClient({ getCityCode: () => reviewCity });
}

export function reviewData<T>(result: { data?: T }): NonNullable<T> {
  if (result.data == null) throw new Error("服务未返回审核数据。");
  return result.data;
}
export const citiesQuery = queryOptions({
  queryKey: ["console", "review", "cities"],
  queryFn: async ({ signal }) =>
    reviewData(await reviewClient().fetch.GET("/api/v1/review/cities", { signal })),
});

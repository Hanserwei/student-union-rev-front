import { HttpResponse, http } from "msw/http";
import { expect, it } from "vitest";
import type { components } from "../src";
import {
  ApiProblemError,
  createWebClient,
  isConflictError,
  isForbiddenError,
  isUnauthorizedError,
} from "../src";
import { server } from "./server";

const path = "/api/v1/public/ping";
const problem = {
  status: 409,
  code: "CONFLICT",
  title: "版本冲突",
  detail: "请刷新后重试",
  traceId: "019435ff-ae55-76d0-9552-10d4b0a9c9bd",
  instance: path,
  timestamp: "2026-12-04T00:00:00Z",
  fieldErrors: [{ field: "expectedVersion", message: "版本已变更" }],
} satisfies components["schemas"]["ApiProblem"];

it("RFC 9457 响应保留字段错误、追踪编号与版本冲突状态", async () => {
  server.use(
    http.get(`*${path}`, () =>
      HttpResponse.json(problem, {
        status: 409,
        headers: { "Content-Type": "application/problem+json; charset=utf-8" },
      }),
    ),
  );

  const failure = await createWebClient()
    .fetch.GET(path)
    .catch((error: unknown) => error);

  expect(failure).toBeInstanceOf(ApiProblemError);
  expect(failure).toMatchObject(problem);
  expect(isConflictError(failure)).toBe(true);
});

it.each([
  [401, isUnauthorizedError],
  [403, isForbiddenError],
] as const)("HTTP %i 即使携带非标准响应也能触发对应权限守卫", async (status, predicate) => {
  server.use(http.get(`*${path}`, () => new HttpResponse(null, { status })));

  const failure = await createWebClient()
    .fetch.GET(path)
    .catch((error: unknown) => error);

  expect(predicate(failure)).toBe(true);
});

it("上游返回 HTML 时错误文案脱敏且保留请求头排障编号", async () => {
  server.use(
    http.get(`*${path}`, () =>
      HttpResponse.html("<h1>private backend details</h1>", {
        status: 502,
        headers: { "X-Request-Id": "proxy-id" },
      }),
    ),
  );

  const failure = createWebClient().fetch.GET(path);

  await expect(failure).rejects.toMatchObject({
    status: 502,
    message: "服务暂时不可用，请稍后重试。",
    traceId: "proxy-id",
    fieldErrors: [],
  });
});

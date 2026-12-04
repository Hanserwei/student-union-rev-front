import problemCodes from "./generated/problem-codes.json" with { type: "json" };
import type { components } from "./generated/schema";

type Problem = components["schemas"]["ApiProblem"];
type FieldError = Problem["fieldErrors"][number];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFieldError(value: unknown): value is FieldError {
  return isObject(value) && typeof value.field === "string" && typeof value.message === "string";
}

function isCode(value: unknown): value is Problem["code"] {
  return typeof value === "string" && problemCodes.includes(value);
}

function textOrUndefined(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/** RFC 9457 请求错误。HTTP 状态取自响应行，代理错误和缺失的可选字段保留为 undefined。 */
export class ApiProblemError extends Error {
  readonly status: number;
  readonly code: Problem["code"] | undefined;
  readonly title: string | undefined;
  readonly detail: string | undefined;
  readonly traceId: string | undefined;
  readonly instance: string | undefined;
  readonly timestamp: string | undefined;
  readonly fieldErrors: readonly FieldError[];

  constructor(response: Response, body: unknown) {
    const fields = isObject(body) ? body : {};
    const title = textOrUndefined(fields.title);
    const detail = textOrUndefined(fields.detail);
    // 上游 5xx 的诊断详情只供排障，默认 Error.message 可直接展示。
    super(
      response.status >= 500
        ? "服务暂时不可用，请稍后重试。"
        : (detail ?? title ?? `请求失败（HTTP ${response.status}）`),
    );
    this.name = "ApiProblemError";
    this.status = response.status;
    this.code = isCode(fields.code) ? fields.code : undefined;
    this.title = title;
    this.detail = detail;
    this.instance = textOrUndefined(fields.instance);
    this.timestamp = textOrUndefined(fields.timestamp);
    this.traceId =
      textOrUndefined(fields.traceId) ?? response.headers.get("X-Request-Id") ?? undefined;
    this.fieldErrors = Array.isArray(fields.fieldErrors)
      ? fields.fieldErrors.filter(isFieldError)
      : [];
  }
}

/** 读取失败响应体一次。代理 HTML 和损坏的 JSON 仍能保留 HTTP 状态及请求编号。 */
export async function decodeProblem(response: Response): Promise<ApiProblemError> {
  const mediaType = response.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase();
  const body: unknown =
    mediaType === "application/problem+json"
      ? await response.json().catch(() => undefined)
      : undefined;
  return new ApiProblemError(response, body);
}

/** 识别 409 冲突以便调用方重新读取最新版本。 */
export function isConflictError(error: unknown): error is ApiProblemError {
  return error instanceof ApiProblemError && error.status === 409;
}

/** 识别 401 以便路由在会话失效时回到安全页。 */
export function isUnauthorizedError(error: unknown): error is ApiProblemError {
  return error instanceof ApiProblemError && error.status === 401;
}

/** 识别 403 权限或站点授权不足。 */
export function isForbiddenError(error: unknown): error is ApiProblemError {
  return error instanceof ApiProblemError && error.status === 403;
}

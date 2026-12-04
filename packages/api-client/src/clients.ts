import createFetchClient from "openapi-fetch";
import createQueryClient from "openapi-react-query";
import type {
  AdminPaths,
  ApiClient,
  ClientOptions,
  ReviewClientOptions,
  ReviewPaths,
  WebClientOptions,
  WebPaths,
} from "./client-types";
import { csrfForWrite, refreshForOrigin } from "./csrf";
import { decodeProblem } from "./problem";

const cityHeader = "X-City-Code";
const writeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const sessionChanges: ReadonlySet<string> = new Set([
  "/api/v1/public/auth/login",
  "/api/v1/public/auth/register",
  "/api/v1/public/auth/telegram/login",
  "/api/v1/auth/logout",
] satisfies (keyof WebPaths)[]);

type Scope = "web" | "review" | "admin";

function namespaceOf(pathname: string): Scope {
  if (pathname.startsWith("/api/v1/admin/")) return "admin";
  if (pathname.startsWith("/api/v1/review/")) return "review";
  return "web";
}

function assertRequestScope(request: Request, scope: Scope, origin: string): void {
  const url = new URL(request.url);
  if (
    url.origin !== origin ||
    !url.pathname.startsWith("/api/v1/") ||
    namespaceOf(url.pathname) !== scope
  ) {
    throw new Error("请求超出当前客户端的同源 API 范围。");
  }
  // 管理操作的城市必须是显式参数，阻断 C 端残留请求头，防止跨城误操作。
  if (scope === "admin" && request.headers.has(cityHeader))
    throw new Error("管理端禁止发送 X-City-Code。");
}

function createScopedClient<Paths extends object>(
  scope: Scope,
  options: ClientOptions,
  getCityCode?: () => string | undefined,
): ApiClient<Paths> {
  const origin = new URL(options.baseUrl ?? globalThis.location.origin).origin;
  if (globalThis.location?.origin && origin !== globalThis.location.origin) {
    throw new Error("浏览器 API 客户端必须使用同源代理。");
  }
  const send = async (request: Request): Promise<Response> => {
    assertRequestScope(request, scope, origin);
    // 授权城市发现先于城市选择，旧工作区或调用方残留的城市头不能限制授权清单。
    const discoveringCities =
      scope === "review" &&
      request.method === "GET" &&
      new URL(request.url).pathname === "/api/v1/review/cities";
    const city = discoveringCities ? undefined : getCityCode?.()?.trim();
    if (scope === "review" && !discoveringCities && !city)
      throw new Error("请先选择已授权的审核城市。");
    if (city) request.headers.set(cityHeader, city);
    else if (getCityCode) request.headers.delete(cityHeader);
    if (writeMethods.has(request.method)) {
      request.headers.set("X-XSRF-TOKEN", await csrfForWrite(origin));
    }
    return globalThis.fetch(request, { credentials: "include", redirect: "error" });
  };
  const client = createFetchClient<Paths>({ baseUrl: origin, credentials: "include", fetch: send });
  client.use({
    onRequest({ request, options: requestOptions }) {
      // openapi-fetch 允许单次调用替换 fetch。禁止绕过最终发送边界及 Cookie 策略。
      if (requestOptions.fetch !== send) throw new Error("禁止覆盖客户端传输。");
      assertRequestScope(request, scope, origin);
    },
    async onResponse({ request, schemaPath, response }) {
      if (!response.ok) throw await decodeProblem(response);
      if (request.method === "POST" && sessionChanges.has(schemaPath)) {
        // 四个认证端点成功后旧 Cookie 失效。先完成轮换，调用方再继续写入。
        await refreshForOrigin(origin);
      }
    },
  });
  return {
    fetch: client,
    query: createQueryClient(client),
    refreshCsrfToken: () => refreshForOrigin(origin),
  };
}

/** 创建公开与会员客户端。省略城市覆写时，域名映射由服务端完成。 */
export function createWebClient(options: WebClientOptions = {}): ApiClient<WebPaths> {
  return createScopedClient("web", options, options.getCityCode);
}

/** 创建审核客户端。每次发出请求时读取选中的授权城市并覆盖同名请求头。 */
export function createReviewClient(options: ReviewClientOptions): ApiClient<ReviewPaths> {
  return createScopedClient("review", options, options.getCityCode);
}

/** 创建管理客户端。管理 API 的城市只允许由路径、查询或请求体表达。 */
export function createAdminClient(options: ClientOptions = {}): ApiClient<AdminPaths> {
  return createScopedClient("admin", options);
}

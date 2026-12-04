import type { Client } from "openapi-fetch";
import type { OpenapiQueryClient } from "openapi-react-query";
import type { paths } from "./generated/schema";

type AdminKey = Extract<keyof paths, `/api/v1/admin/${string}`>;
type ReviewKey = Extract<keyof paths, `/api/v1/review/${string}`>;

export type WebPaths = Omit<paths, AdminKey | ReviewKey>;
export type ReviewPaths = Pick<paths, ReviewKey>;
export type AdminPaths = Pick<paths, AdminKey>;

/** 同源 API 入口；浏览器默认使用当前 origin。独立测试运行器可显式指定 origin。 */
export interface ClientOptions {
  baseUrl?: string;
}

/** C 端可覆写当前城市；返回 undefined 时由后端按访问域名选择。 */
export interface WebClientOptions extends ClientOptions {
  getCityCode?: () => string | undefined;
}

/** 审核端须提供当前授权城市。回调尚未选定城市时，客户端会中止请求。 */
export interface ReviewClientOptions extends ClientOptions {
  getCityCode: () => string | undefined;
}

/** 传输与 Query 共用同一套路径、城市与会话边界；refreshCsrfToken 强制重新握手。 */
export interface ApiClient<Paths extends object> {
  fetch: Omit<Client<Paths>, "use" | "eject">;
  query: OpenapiQueryClient<Paths>;
  refreshCsrfToken: () => Promise<void>;
}

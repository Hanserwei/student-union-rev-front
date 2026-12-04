import { decodeProblem } from "./problem";

const cookieName = "XSRF-TOKEN=";
const pending = new Map<string, Promise<void>>();

function readCookie(): string | undefined {
  const cookie = globalThis.document?.cookie
    .split(";")
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(cookieName));
  if (!cookie) return undefined;
  return decodeURIComponent(cookie.slice(cookieName.length)) || undefined;
}

async function ping(origin: string): Promise<void> {
  // 后端借此 GET 下发浏览器可读的双重提交 Cookie；缓存命中会跳过 Set-Cookie。
  const response = await globalThis.fetch(new URL("/api/v1/public/ping", origin), {
    credentials: "include",
    redirect: "error",
    cache: "no-store",
  });
  if (!response.ok) throw await decodeProblem(response);
  await response.body?.cancel();
}

function startPing(origin: string): Promise<void> {
  const previous = pending.get(origin);
  // 不同客户端共享同源 Cookie。认证成功后的握手须在旧握手之后，避免复用上一个会话。
  const next = (
    previous ? previous.catch(() => undefined).then(() => ping(origin)) : ping(origin)
  ).finally(() => {
    if (pending.get(origin) === next) pending.delete(origin);
  });
  pending.set(origin, next);
  return next;
}

/** 对当前同源会话强制执行 CSRF 握手。客户端已在四个认证端点成功后自动调用。 */
export function refreshCsrfToken(): Promise<void> {
  return refreshForOrigin(globalThis.location.origin);
}

export async function refreshForOrigin(origin: string): Promise<void> {
  await startPing(origin);
  if (!readCookie())
    throw new Error("未收到 XSRF-TOKEN Cookie，请检查同源代理或浏览器 Cookie 设置。");
}

export async function csrfForWrite(origin: string): Promise<string> {
  // 并发写请求等待同一轮预热，且始终从 Cookie 取值，不在客户端缓存会话令牌。
  if (!pending.has(origin) && !readCookie()) startPing(origin);
  while (pending.has(origin)) await pending.get(origin);
  const token = readCookie();
  if (!token) throw new Error("缺少 XSRF-TOKEN Cookie，写请求已中止。");
  return token;
}

import { z } from "zod";

/** Router 和浏览器都可能规范化路径，检查解码后的路径以排除协议相对地址与反斜杠。 */
export function safeRedirect(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return "/me";
  try {
    const origin = "https://local.invalid";
    const path = decodeURIComponent(value.split(/[?#]/, 1)[0] ?? "");
    const decoded = new URL(path, origin);
    if (
      path.includes("\\") ||
      /\p{Cc}/u.test(path) ||
      decoded.pathname.startsWith("//") ||
      decoded.origin !== origin
    )
      return "/me";
    const target = new URL(value, origin);
    return target.origin === origin ? target.pathname + target.search + target.hash : "/me";
  } catch {
    return "/me";
  }
}

export const loginSearch = z.object({
  redirect: z.string().transform(safeRedirect).optional().catch(undefined),
});
export const registerSearch = loginSearch.extend({
  inviteCode: z
    .union([z.string(), z.number().int().transform(String)])
    .optional()
    .catch(undefined),
});

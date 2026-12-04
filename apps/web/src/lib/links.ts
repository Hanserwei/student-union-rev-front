/** 与公开内容契约一致，仅允许有效、无用户凭据的绝对 HTTPS 外链。 */
export function safeHttps(value?: string | null): string | undefined {
  const authority = value && /^https:\/\/([^/?#]+)/i.exec(value)?.[1];
  if (
    !value ||
    !authority ||
    /[@\\\s]/.test(authority) ||
    authority.endsWith(":") ||
    value.includes("\\")
  )
    return undefined;
  try {
    const url = new URL(value);
    return url.hostname && url.port !== "0" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

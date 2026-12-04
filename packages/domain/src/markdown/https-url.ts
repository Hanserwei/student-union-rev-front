// 后端 ExternalUrl 只接受无凭据、端口有效的绝对 HTTPS 地址。拒绝浏览器自动纠正的空主机与反斜线写法。
export function httpsUrl(value: string): string | undefined {
  const authority = /^https:\/\/([^/?#]+)/i.exec(value)?.[1];
  if (!authority || authority.includes("@") || authority.endsWith(":") || value.includes("\\"))
    return undefined;
  try {
    const url = new URL(value);
    return url.hostname && url.port !== "0" ? value : undefined;
  } catch {
    return undefined;
  }
}

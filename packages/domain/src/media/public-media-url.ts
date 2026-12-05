import { httpsUrl } from "../markdown/https-url";

/** 服务端本地公开存储签发的同源路径白名单，与后端 PublicMediaUrl 对象键正则保持一致。 */
const LOCAL_PUBLIC_MEDIA_PATH =
  /^\/api\/v1\/public\/media\/(?:listing-public|content-cover|collection-cover|activity-cover|auction-cover)\/[0-9]{4}\/(?:0[1-9]|1[0-2])\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:jpg|png|webp|gif|mp4|webm)$/;

/**
 * 校验公开媒体地址（封面、缩略图、公开图集），并保留有效地址的原始编码。
 * 同时接受无凭据的绝对 HTTPS 地址以及后端本地模式签发的同源 `/api/v1/public/media/...` 路径；
 * 其他协议、非法路径或空值统一返回 `undefined`。
 */
export function safePublicMediaUrl(value?: string | null): string | undefined {
  if (!value) return undefined;
  // 浏览器会自动修正空白和控制字符，后端按原始 URI 校验并拒绝此类地址。
  if (/[\s\p{Cc}]|%(?![0-9a-f]{2})/iu.test(value)) return undefined;
  if (value.startsWith("/")) {
    return LOCAL_PUBLIC_MEDIA_PATH.test(value) ? value : undefined;
  }
  return httpsUrl(value);
}

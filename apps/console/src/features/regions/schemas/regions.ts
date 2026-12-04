import { z } from "zod";
import { position } from "../../../lib/forms/position";

export const regionsSearch = z.object({
  cityCode: z.string().trim().min(1).optional().catch(undefined),
  districtCity: z.string().trim().min(1).optional().catch(undefined),
});
export const districtFormSchema = z.object({
  code: z.string().trim().min(1, "请填写行政区编码"),
  name: z.string().trim().min(1, "请填写名称"),
  sortOrder: position,
  enabled: z.boolean(),
});
export const cityFormSchema = districtFormSchema.extend({
  code: z.string().regex(/^[a-z0-9]{1,16}$/, "城市代码限 1–16 位小写字母或数字"),
  siteDomain: z
    .string()
    .trim()
    .min(1, "请填写站点域名")
    .refine((value) => {
      try {
        return new URL(`https://${value}`).hostname === value.toLowerCase();
      } catch {
        return false;
      }
    }, "请填写主机名，例如 cd.example.org"),
  supportContactUrl: z.union([
    z.literal(""),
    z.url({ protocol: /^https$/, error: "请填写 HTTPS 客服链接" }).refine((value) => {
      const url = URL.parse(value);
      return Boolean(url && !url.username && !url.password && url.port !== "0");
    }, "客服链接不能包含用户凭据，且须使用有效端口"),
  ]),
});

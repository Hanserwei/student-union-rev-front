import { z } from "zod";

// 编号与路径保留大小写、加号和组合字符。服务端以完整路径段区分当前编号与历史别名。
export const pathSegment = z
  .string()
  .min(1, "请填写路径标识")
  .refine((value) => {
    if (value === "." || value === "..") return false;
    return ![...value].some(
      (char) =>
        " /\\;?#%".includes(char) ||
        /\p{Z}/u.test(char) ||
        char.charCodeAt(0) < 32 ||
        (char.charCodeAt(0) >= 127 && char.charCodeAt(0) <= 159),
    );
  }, "请使用单个路径段，避开空白、点段或路径分隔符");
export const displayCodeSchema = pathSegment.refine(
  (code) => !["filters", "suggest", "search"].includes(code),
  "编号与车库固定路径重名",
);
export const publicUrl = z
  .url({ protocol: /^https$/, error: "请填写 HTTPS 公开链接" })
  .refine((value) => {
    const url = URL.parse(value);
    return Boolean(url && !url.username && !url.password && url.port !== "0");
  }, "公开链接必须使用合法端口并移除身份凭据");

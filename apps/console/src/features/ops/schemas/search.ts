import { z } from "zod";
import { limitCatalogPage } from "../../../lib/catalog-search";
import { utcInput, utcIso, utcValue } from "../../../lib/utc-input";

export const jobStates = ["PENDING", "PROCESSING", "SUCCEEDED", "FAILED"] as const;
export const eventStates = ["PUBLISHED", "PROCESSING", "FAILED", "RESUBMITTED"] as const;
export const accessActions = ["UPLOAD", "BIND_REPORT", "READ_METADATA", "READ_CONTENT"] as const;
const text = z
  .union([z.string(), z.number(), z.boolean()])
  .transform(String)
  .pipe(z.string().trim().min(1))
  .optional()
  .catch(undefined);
const uuid = z.guid().optional().catch(undefined);
const instant = z.iso.datetime({ offset: true }).optional().catch(undefined);
const pagination = {
  page: z.coerce.number().int().min(0).optional().catch(undefined),
  size: z.coerce.number().int().min(1).max(100).optional().catch(undefined),
};
function capPage<T extends { page?: number | undefined; size?: number | undefined }>(search: T): T {
  if (search.page === undefined) return search;
  return { ...search, page: limitCatalogPage({ page: search.page, size: search.size ?? 20 }).page };
}
export const eventSearch = z
  .object({
    ...pagination,
    status: z.enum(eventStates).optional().catch(undefined),
    eventType: text,
    listenerId: text,
  })
  .transform(capPage);
export const mediaSearch = z
  .object({
    ...pagination,
    tab: z.enum(["jobs", "audit"]).optional().catch(undefined),
    cityCode: text,
    assetId: uuid,
    status: z.enum(jobStates).optional().catch(undefined),
    reportId: uuid,
    actorUserId: uuid,
    action: z.enum(accessActions).optional().catch(undefined),
    granted: z
      .stringbool({ truthy: ["true"], falsy: ["false"] })
      .or(z.boolean())
      .optional()
      .catch(undefined),
    from: instant,
    to: instant,
  })
  .transform(capPage);
export type EventSearch = z.output<typeof eventSearch>;
export type MediaSearch = z.output<typeof mediaSearch>;

const optionalUuid = z
  .string()
  .trim()
  .pipe(z.union([z.literal(""), z.guid()], { error: "请输入完整的 UUID" }));
export const mediaFilterSchema = z
  .object({
    status: z.string(),
    cityCode: z.string(),
    assetId: optionalUuid,
    reportId: optionalUuid,
    actorUserId: optionalUuid,
    action: z.string(),
    granted: z.string(),
    from: utcInput.or(z.literal("")),
    to: utcInput.or(z.literal("")),
  })
  .refine(({ from, to }) => !from || !to || Date.parse(`${from}Z`) <= Date.parse(`${to}Z`), {
    path: ["to"],
    message: "结束时间不能早于开始时间",
  });
export function mediaFilterValues(search: MediaSearch): z.input<typeof mediaFilterSchema> {
  return {
    status: search.status ?? "",
    cityCode: search.cityCode ?? "",
    assetId: search.assetId ?? "",
    reportId: search.reportId ?? "",
    actorUserId: search.actorUserId ?? "",
    action: search.action ?? "",
    granted: search.granted?.toString() ?? "",
    from: utcValue(search.from),
    to: utcValue(search.to),
  };
}

export function mediaFilterBound(value: string, initial?: string): string | undefined {
  if (!value) return undefined;
  // 审计深链可精确到纳秒，重新提交其他筛选项时保留原始的半开窗口边界。
  return initial && value === utcValue(initial) ? initial : utcIso(value);
}

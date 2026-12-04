import { formatLocal } from "@student-union/domain";
import { z } from "zod";
import { limitCatalogPage } from "../../../lib/catalog-search";

// 路由会把裸查询值 123、true 解为数字或布尔值，审计标识符仍按后端文本字段精确匹配。
const term = z
  .union([z.string(), z.number(), z.boolean()])
  .transform(String)
  .pipe(z.string().trim().min(1))
  .optional()
  .catch(undefined);
const instant = z.iso.datetime({ offset: true }).optional().catch(undefined);

export const auditSearch = z
  .object({
    actorUserId: term,
    module: term,
    action: term,
    targetType: term,
    targetId: term,
    cityCode: term,
    from: instant,
    to: instant,
    page: z.coerce.number().int().nonnegative().optional().catch(undefined),
    size: z.coerce.number().int().min(1).max(100).optional().catch(undefined),
  })
  .transform((search) => {
    if (search.page === undefined) return search;
    return {
      ...search,
      page: limitCatalogPage({ page: search.page, size: search.size ?? 20 }).page,
    };
  });

export type AuditSearch = z.output<typeof auditSearch>;

function inputTime(iso?: string): string {
  return iso ? formatLocal(new Date(iso), undefined, "yyyy-MM-dd'T'HH:mm:ss.SSS") : "";
}

function utcBound(local: string, original?: string): string | undefined {
  if (!local) return undefined;
  // 夏令时回拨时两个时刻可能显示为同一个钟点。未改动该边界时，保留 URL 代表的原始时刻。
  return original && local === inputTime(original) ? original : new Date(local).toISOString();
}

type FilterValues = Record<Exclude<keyof AuditSearch, "page" | "size">, string>;

export function auditFilterValues(search: AuditSearch): FilterValues {
  return {
    actorUserId: search.actorUserId ?? "",
    module: search.module ?? "",
    action: search.action ?? "",
    targetType: search.targetType ?? "",
    targetId: search.targetId ?? "",
    cityCode: search.cityCode ?? "",
    from: inputTime(search.from),
    to: inputTime(search.to),
  };
}

export function auditFilterSchema(initial: AuditSearch): z.ZodType<FilterValues, FilterValues> {
  const localTime = z
    .string()
    .refine((v) => !v || Number.isFinite(Date.parse(v)), "请输入有效的本地时间");
  return z
    .object({
      actorUserId: z
        .string()
        .trim()
        .pipe(z.union([z.literal(""), z.guid()], { error: "请输入有效的操作者 UUID" })),
      module: z.string(),
      action: z.string(),
      targetType: z.string(),
      targetId: z.string(),
      cityCode: z.string(),
      from: localTime,
      to: localTime,
    })
    .refine(
      ({ from, to }) => {
        if (!from || !to || !Number.isFinite(Date.parse(from)) || !Number.isFinite(Date.parse(to)))
          return true;
        return (
          Date.parse(utcBound(from, initial.from) ?? "") <=
          Date.parse(utcBound(to, initial.to) ?? "")
        );
      },
      { path: ["to"], message: "结束时间不能早于开始时间" },
    );
}

export function applyAuditFilters(values: FilterValues, search: AuditSearch): AuditSearch {
  return auditSearch.parse({
    ...values,
    from: utcBound(values.from, search.from),
    to: utcBound(values.to, search.to),
    page: 0,
    size: search.size,
  });
}

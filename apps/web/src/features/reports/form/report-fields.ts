import type { components } from "@student-union/api-client";
import { z } from "zod";
import type { EvidenceItem } from "../evidence/evidence-item";

type Schema = components["schemas"];
type Request = Schema["SubmitReportRequest"];
export type ReportValues = {
  [K in Exclude<keyof Request, "evidences">]-?: NonNullable<Request[K]>;
} & { evidences: EvidenceItem[] };
export type ReportName = keyof ReportValues;

export const fieldLabels = {
  ageBracket: "成年年龄区间",
  valueRating: "性价比评分",
  recommendationRating: "推荐度评分",
  heightLabel: "身高",
  weightLabel: "体重",
  bodyTypeLabel: "体型",
  photoSimilarityLabel: "照片相似度",
  serviceItems: "服务项目",
  experienceText: "体验正文",
  anonymous: "匿名发布",
  evidences: "私有审核凭证",
} satisfies Record<ReportName, string>;

const inputTypes = {
  ageBracket: "select",
  valueRating: "rating",
  recommendationRating: "rating",
  heightLabel: "text",
  weightLabel: "text",
  bodyTypeLabel: "text",
  photoSimilarityLabel: "text",
  serviceItems: "text-list",
  experienceText: "textarea",
  anonymous: "switch",
  evidences: "image-list",
} as const satisfies Record<ReportName, string>;

export type ActiveField = Schema["ReportField"] & { name: ReportName };

export function isReportName(name: string): name is ReportName {
  return Object.hasOwn(inputTypes, name);
}

export function readFields(options: Schema["ReportFormOptions"]): ActiveField[] | undefined {
  const fields: ActiveField[] = [];
  for (const field of options.fields ?? []) {
    const name = field.name;
    if (!name || !isReportName(name) || inputTypes[name] !== field.inputType) {
      if (field.required) return;
      continue;
    }
    if (fields.some((entry) => entry.name === name)) return;
    fields.push({ ...field, name });
  }
  // 这四个字段是提交契约必填项；字典缺失时暂停投稿，避免以本地年龄或评分值补全。
  for (const key of ["ageBracket", "experienceText", "recommendationRating", "valueRating"]) {
    const field = fields.find((entry) => entry.name === key);
    if (!field || (key !== "experienceText" && !field.suggestions?.length)) return;
  }
  return fields;
}

export function emptyReport(member: boolean): ReportValues {
  return {
    ageBracket: "",
    heightLabel: "",
    weightLabel: "",
    bodyTypeLabel: "",
    photoSimilarityLabel: "",
    serviceItems: [],
    valueRating: 0,
    recommendationRating: 0,
    experienceText: "",
    anonymous: !member,
    evidences: [],
  };
}

/** 字数与服务端一致，按 Unicode 码点而非 UTF-16 代码单元计算。 */
export function charCount(text: string): number {
  return [...text].length;
}

export function textError(value: string, field: ActiveField): string | undefined {
  const length = charCount(value.trim());
  if (!length && field.required) return "请填写此项。";
  if (length && field.minLength != null && length < field.minLength)
    return `至少填写 ${field.minLength} 字。`;
  if (field.maxLength != null && length > field.maxLength)
    return `最多填写 ${field.maxLength} 字。`;
}

export function reportSchema(fields: ActiveField[]): z.ZodType<ReportValues, ReportValues> {
  return z.custom<ReportValues>().superRefine((values, ctx) => {
    for (const field of fields) {
      const value = values[field.name];
      let message: string | undefined;
      if (typeof value === "string") {
        message = textError(value, field);
        if (field.inputType === "select" && !field.suggestions?.includes(value))
          message = "请选择有效的成年年龄区间。";
      } else if (
        typeof value === "number" &&
        (!Number.isInteger(value) || value < 1 || value > (field.suggestions?.length ?? 0))
      ) {
        message = "请选择评分。";
      } else if (Array.isArray(value)) {
        if (!value.length && field.required) message = "请至少添加一项。";
        if (field.maxItems != null && value.length > field.maxItems)
          message = `最多可添加 ${field.maxItems} 项。`;
        for (const item of value) {
          if (typeof item === "string" && textError(item, field)) message = textError(item, field);
        }
      }
      if (message) ctx.addIssue({ code: "custom", path: [field.name], message });
    }
  });
}

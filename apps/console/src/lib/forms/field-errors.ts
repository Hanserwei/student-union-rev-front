import { ApiProblemError } from "@student-union/api-client";

export function remoteFieldErrors(
  error: unknown,
  fieldName?: (path: string) => string,
): Record<string, string[]> {
  const fields: Record<string, string[]> = Object.create(null);
  if (error instanceof ApiProblemError && error.status < 500) {
    for (const { field, message } of error.fieldErrors) {
      if (!field || !message) continue;
      // 多值文本框可聚合同一字段的索引错误，独立数组控件保留完整路径。
      const name = fieldName?.(field) ?? field;
      fields[name] = [...(fields[name] ?? []), message];
    }
  }
  return fields;
}

export function errorText(errors: readonly unknown[]): string {
  return errors
    .flat()
    .map((error) => {
      if (typeof error === "string") return error;
      if (
        error &&
        typeof error === "object" &&
        "message" in error &&
        typeof error.message === "string"
      )
        return error.message;
      return "";
    })
    .filter(Boolean)
    .join("；");
}

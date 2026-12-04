import { ApiProblemError } from "@student-union/api-client";

export function remoteFieldErrors(error: unknown): Record<string, string[]> {
  const fields: Record<string, string[]> = Object.create(null);
  if (error instanceof ApiProblemError && error.status < 500) {
    for (const { field, message } of error.fieldErrors) {
      if (field && message) fields[field] = [...(fields[field] ?? []), message];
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

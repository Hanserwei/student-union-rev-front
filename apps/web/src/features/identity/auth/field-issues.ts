import { ApiProblemError } from "@student-union/api-client";

export function fieldIssues(error: unknown): Record<string, string[]> {
  const groups = new Map<string, string[]>();
  if (error instanceof ApiProblemError && error.status < 500) {
    for (const { field, message } of error.fieldErrors) {
      if (field && message) groups.set(field, [...(groups.get(field) ?? []), message]);
    }
  }
  return Object.fromEntries(groups);
}

export function issueText(errors: readonly unknown[]): string {
  return errors
    .flatMap((issue) => {
      if (typeof issue === "string") return [issue];
      if (
        issue &&
        typeof issue === "object" &&
        "message" in issue &&
        typeof issue.message === "string"
      )
        return [issue.message];
      return [];
    })
    .join("；");
}

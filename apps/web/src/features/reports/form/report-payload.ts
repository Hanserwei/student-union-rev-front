import type { components } from "@student-union/api-client";
import type { ActiveField, ReportValues } from "./report-fields";

/** 仅提交本次表单展示的可选字段；私有图片只发送认领信息，游客署名始终匿名。 */
export function reportPayload(
  values: ReportValues,
  fields: ActiveField[],
  member: boolean,
): components["schemas"]["SubmitReportRequest"] {
  const body: components["schemas"]["SubmitReportRequest"] = {
    ageBracket: values.ageBracket,
    valueRating: values.valueRating,
    recommendationRating: values.recommendationRating,
    experienceText: values.experienceText.trim(),
  };
  for (const { name } of fields) {
    switch (name) {
      case "heightLabel":
      case "weightLabel":
      case "bodyTypeLabel":
      case "photoSimilarityLabel":
        if (values[name].trim()) body[name] = values[name].trim();
        break;
      case "serviceItems":
        body.serviceItems = values.serviceItems;
        break;
      case "evidences":
        body.evidences = values.evidences.flatMap((item) =>
          item.status === "ready" ? [item.claim] : [],
        );
        break;
      case "anonymous":
        body.anonymous = values.anonymous;
        break;
    }
  }
  if (!member) body.anonymous = true;
  return body;
}

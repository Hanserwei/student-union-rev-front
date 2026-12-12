import type { components } from "../../packages/api-client/src";

export const listing = {
  id: "20000000-0000-0000-0000-000000000001",
  displayCode: "CD-101",
  stageName: "青禾",
  verifiedBadge: false,
  age: null,
  realShotCount: 0,
} satisfies components["schemas"]["ListingDetailResponse"];

const rating = ["较低", "偏低", "一般", "较高", "很高"];
const form = {
  maxEvidenceCount: 9,
  maxExperienceLength: 200,
  minExperienceLength: 10,
  maxLabelLength: 32,
  maxServiceItems: 4,
  fields: [
    {
      name: "experienceText",
      inputType: "textarea",
      required: true,
      minLength: 10,
      maxLength: 200,
    },
    {
      name: "ageBracket",
      inputType: "text",
      required: false,
      maxLength: 32,
      suggestions: ["25–34"],
    },
    { name: "valueRating", inputType: "rating", required: true, suggestions: rating },
    { name: "recommendationRating", inputType: "rating", required: true, suggestions: rating },
    { name: "anonymous", inputType: "switch", required: false },
    { name: "evidences", inputType: "image-list", required: false, maxItems: 9 },
  ],
} satisfies components["schemas"]["ReportFormOptions"];

export const browseResponses = new Map<string, unknown>([
  ["/public/listings", { items: [listing], totalElements: 1 }],
  ["/public/listings/filters", {}],
  ["/public/listings/CD-101", listing],
  ["/public/listings/CD-101/reports", { items: [], totalElements: 0 }],
  ["/public/regions", { currentCity: { cityCode: "cd", name: "成都" } }],
  ["/public/regions/current/districts", []],
  ["/public/notices/active", []],
  ["/public/collections", []],
  ["/public/reports/form-options", form],
]);

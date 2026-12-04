import { z } from "zod";
import { catalogPageSearch, limitCatalogPage } from "../../../lib/catalog-search";

const text = z.union([z.string(), z.number(), z.boolean()]).transform(String).catch("").default("");
const flag = z
  .union([
    z.boolean().transform((value): "true" | "false" => (value ? "true" : "false")),
    z.enum(["true", "false", ""]),
  ])
  .catch("")
  .default("");
export const scope = z.enum(["ALL", "GLOBAL", "CITY"]);
export const contentSearch = catalogPageSearch
  .extend({
    q: text,
    category: text,
    scope: scope.catch("ALL").default("ALL"),
    pinned: flag,
    featured: flag,
    enabled: flag,
    activeNow: flag,
  })
  .transform(limitCatalogPage);
export type ContentSearch = z.output<typeof contentSearch>;
export function booleanFilter(value: string): boolean | null {
  return value === "" ? null : value === "true";
}

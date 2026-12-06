import { z } from "zod";
import { position } from "../../../lib/forms/position";

export const tagsSearch = z.object({
  groupId: z.uuid().optional().catch(undefined),
  q: z.union([z.string(), z.number(), z.boolean()]).transform(String).optional().catch(undefined),
});
const dictionaryEntry = z.object({
  code: z.string().trim().min(1, "请填写编码"),
  name: z.string().trim().min(1, "请填写名称"),
  sortOrder: position,
  enabled: z.boolean(),
});
export const groupSchema = dictionaryEntry.extend({ multiSelect: z.boolean() });
export const tagSchema = dictionaryEntry.extend({
  groupId: z.uuid("请选择标签组"),
  description: z.string(),
  supportNote: z.string(),
  quickFilter: z.boolean(),
});

import { z } from "zod";

/** 服务端最多接受 10,000 的 offset，包括分页器生成的链接。 */
export function limitPage(page: number, size: number): number {
  return Math.min(Math.max(0, page), Math.floor(10_000 / size));
}

export const pagingSchema = z
  .object({
    page: z.coerce.number().int().nonnegative().default(0).catch(0),
    size: z.coerce.number().int().min(1).max(100).default(20).catch(20),
  })
  .transform(({ page, size }) => ({ page: limitPage(page, size), size }));

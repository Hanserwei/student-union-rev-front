import { z } from "zod";
import { keywordSchema } from "../schemas/browse";

const historyKey = "student-union.web.search-history";
const limit = 8;

export function readHistory(): string[] {
  try {
    return z
      .array(keywordSchema)
      .parse(JSON.parse(localStorage.getItem(historyKey) ?? "[]"))
      .slice(0, limit);
  } catch {
    return [];
  }
}

export function writeHistory(entries: string[]): string[] {
  const recent = [...new Set(entries)].slice(0, limit);
  try {
    if (recent.length) localStorage.setItem(historyKey, JSON.stringify(recent));
    else localStorage.removeItem(historyKey);
  } catch {
    // 隐私模式仍允许在本次页面中查看搜索历史。
  }
  return recent;
}

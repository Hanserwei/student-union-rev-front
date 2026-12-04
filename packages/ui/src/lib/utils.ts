import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** 合并调用方与组件的 Tailwind 类，同一工具组由靠后的类覆盖。 */
export function cn(...values: ClassValue[]): string {
  return twMerge(clsx(values));
}

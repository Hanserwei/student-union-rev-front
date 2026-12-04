import { format, isValid, parseISO } from "date-fns";
import { zhCN } from "date-fns/locale/zh-CN";
import { TZDate } from "react-day-picker";

export type PickerZone = "local" | "UTC";
export type PickerKind = "day" | "dateTime";

export function clockInZone(zone: PickerZone): Date {
  return zone === "UTC" ? TZDate.tz("UTC") : new Date();
}

export function calendarDate(value: string, zone: PickerZone): Date | undefined {
  const day = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day.startsWith("0000")) return undefined;
  // 日历比较的是自然日。固定到目标时区正午，避免午夜偏移或宿主时区导致前后移一天。
  const date = parseISO(`${day}T12:00:00${zone === "UTC" ? "Z" : ""}`);
  if (!isValid(date)) return undefined;
  return zone === "UTC" ? TZDate.tz("UTC", date.getTime()) : date;
}

export function validPickerValue(value: string, kind: PickerKind, zone: PickerZone): boolean {
  if (!calendarDate(value, zone)) return false;
  if (kind === "day") return value.length === 10;
  return /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?$/.test(value);
}

export function displayPickerValue(value: string, kind: PickerKind, zone: PickerZone): string {
  const day = calendarDate(value, zone);
  if (!day || !validPickerValue(value, kind, zone)) return value;
  const label = format(day, "PPP", { locale: zhCN });
  return kind === "day" ? label : `${label} ${value.slice(11)}`;
}

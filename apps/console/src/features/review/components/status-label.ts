export function statusLabel(
  labels: Readonly<Record<string, string>>,
  value: string | undefined,
): string {
  return value ? (labels[value] ?? value) : "—";
}

import { maxPosition, position } from "../../../lib/forms/position";

interface OrderedRow {
  sortOrder: string;
}

interface OrderedField<Row extends OrderedRow> {
  swapValues: (from: number, to: number) => void;
  handleChange: (update: (rows: Row[]) => Row[]) => void;
}

export function moveListingRow<Row extends OrderedRow>(
  field: OrderedField<Row>,
  from: number,
  to: number,
): void {
  // 通过数组 API 交换绑定的校验错误和交互状态，避免它们留在原索引。
  field.swapValues(from, to);
  field.handleChange((rows) => rows.map((row, index) => ({ ...row, sortOrder: String(index) })));
}

export function nextListingRowOrder(rows: readonly OrderedRow[]): string {
  const lastPosition = rows.reduce(
    (last, row) =>
      position.safeParse(row.sortOrder).success ? Math.max(last, Number(row.sortOrder)) : last,
    -1,
  );
  return String(Math.min(lastPosition + 1, maxPosition));
}

import { isConflictError } from "@student-union/api-client";
import { useRef, useState } from "react";

interface RowUpdate<Field extends string> {
  pending?: Field;
  error?: unknown;
  blocked: boolean;
}

export interface RowUpdates<Field extends string> {
  get: (id: string | undefined) => RowUpdate<Field> | undefined;
  submit: (id: string | undefined, field: Field, write: () => Promise<void>) => Promise<void>;
  reload: (id: string | undefined, read: () => Promise<boolean>) => Promise<void>;
}

/** 按对象锁定行内操作。切换分栏时保留进行中的请求，409 须等用户重新读取该对象后解锁。 */
export function useRowUpdates<Field extends string>(): RowUpdates<Field> {
  const [rows, setRows] = useState<ReadonlyMap<string, RowUpdate<Field>>>(() => new Map());
  const current = useRef(rows);

  function record(id: string, update?: RowUpdate<Field>): void {
    const next = new Map(current.current);
    if (update) next.set(id, update);
    else next.delete(id);
    // 事件处理器同步取得行锁；界面订阅同一个不可变快照。
    current.current = next;
    setRows(next);
  }

  return {
    get: (id) => (id ? rows.get(id) : undefined),
    submit: async (id, field, write) => {
      if (!id || current.current.get(id)?.blocked) return;
      record(id, { pending: field, blocked: true });
      try {
        await write();
        record(id);
      } catch (error) {
        record(id, { error, blocked: isConflictError(error) });
      }
    },
    reload: async (id, read) => {
      if (!id) return;
      const previous = current.current.get(id);
      if (previous && (await read()) && current.current.get(id) === previous) record(id);
    },
  };
}

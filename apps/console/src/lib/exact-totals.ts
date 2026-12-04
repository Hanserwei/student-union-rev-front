import type { components } from "@student-union/api-client";

type Models = components["schemas"];
type NumericKey<T> = Extract<
  {
    [K in keyof T]-?: NonNullable<T[K]> extends number ? K : never;
  }[keyof T],
  string
>;
type PageName = Extract<keyof Models, `PageResult${string}`>;
type PageItem<Name extends PageName> = Models[Name] extends { items?: (infer Row)[] } ? Row : never;

export type DisplayTotals<T, K extends keyof T> = {
  [P in keyof T]: P extends K ? T[P] | string : T[P];
};

function readObject(
  model: keyof Models,
  text: string | undefined,
  fields: readonly string[],
): object {
  const names = new Set<string>(fields);
  // JSON 的数字会在 reviver 运行前被舍入。source 保留原始词元，无需重新下载或二次解码。
  const result: unknown = JSON.parse(
    text ?? "null",
    (key: string, value: unknown, context?: { source?: string }): unknown => {
      if (!names.has(key) || typeof value !== "number" || Number.isSafeInteger(value)) return value;
      if (!context?.source || !/^-?\d+$/.test(context.source))
        throw new Error("无法精确读取积分，请刷新后再核对。");
      return context.source;
    },
  );
  if (result === null || typeof result !== "object" || Array.isArray(result))
    throw new Error(`未收到有效的数据（${model}）。`);
  return result;
}

/** 金额超出安全整数时保留原始整数文本；其他字段保持生成模型规定的类型。仅用于展示。 */
export function readExactTotals<Name extends keyof Models, Key extends NumericKey<Models[Name]>>(
  model: Name,
  text: string | undefined,
  ...fields: Key[]
): DisplayTotals<Models[Name], Key> {
  return readObject(model, text, fields) as DisplayTotals<Models[Name], Key>;
}

/** 对分页模型的每条流水投影精确金额，分页元数据继续用于数值运算。 */
export function readExactLedgerPage<Name extends PageName, Key extends NumericKey<PageItem<Name>>>(
  model: Name,
  text: string | undefined,
  ...fields: Key[]
): Omit<Models[Name], "items"> & { items?: DisplayTotals<PageItem<Name>, Key>[] } {
  return readObject(model, text, fields) as Omit<Models[Name], "items"> & {
    items?: DisplayTotals<PageItem<Name>, Key>[];
  };
}

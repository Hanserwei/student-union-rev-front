import { remoteFieldErrors } from "../../../lib/forms/field-errors";
import type {
  TransferBundleOptions,
  TransferImportDataset,
  TransferWriteStrategy,
} from "./transfer";

export type ImportFormValues = Required<TransferBundleOptions> & {
  dataset: TransferImportDataset;
  writeStrategy: TransferWriteStrategy;
  files: File[];
};

export const importDefaults: ImportFormValues = {
  dataset: "speech-samples",
  files: [],
  writeStrategy: "JDBC_BATCH",
  cityCode: "",
  mediaPolicy: "COVER_PUBLIC_REST_MEMBER",
  autoCreateDictionaries: true,
  fallbackDistrictCode: "",
  dryRun: true,
};

/** 每个分包独立返回校验结果，相同的公共参数错误在表单控件上只显示一次。 */
export function importFieldErrors(errors: readonly unknown[]): Record<string, string[]> {
  const fields: Record<string, string[]> = Object.create(null);
  for (const error of errors) {
    const issues = remoteFieldErrors(error, (name) => (name === "file" ? "files" : name));
    for (const [name, messages] of Object.entries(issues)) {
      fields[name] = Array.from(new Set([...(fields[name] ?? []), ...messages]));
    }
  }
  return fields;
}

/** 查询参数优先于清单。空白字段应交给清单决定，布尔值为 false 时仍需显式覆盖。 */
export function bundleOptions(value: ImportFormValues): TransferBundleOptions {
  const cityCode = value.cityCode.trim();
  const fallbackDistrictCode = value.fallbackDistrictCode.trim();
  return {
    ...(cityCode ? { cityCode } : {}),
    ...(fallbackDistrictCode ? { fallbackDistrictCode } : {}),
    mediaPolicy: value.mediaPolicy,
    autoCreateDictionaries: value.autoCreateDictionaries,
    dryRun: value.dryRun,
  };
}

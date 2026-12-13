import type {
  TransferBundleOptions,
  TransferImportDataset,
  TransferWriteStrategy,
} from "./transfer";

type ImportFormValues = Required<TransferBundleOptions> & {
  dataset: TransferImportDataset;
  writeStrategy: TransferWriteStrategy;
  file: File | null;
};

export const importDefaults: ImportFormValues = {
  dataset: "speech-samples",
  file: null,
  writeStrategy: "JDBC_BATCH",
  cityCode: "",
  mediaPolicy: "COVER_PUBLIC_REST_MEMBER",
  autoCreateDictionaries: true,
  fallbackDistrictCode: "",
  dryRun: true,
};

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

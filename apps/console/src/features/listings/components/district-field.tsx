import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { CatalogSelect } from "../../../lib/catalog-select";
import { ProblemNotice } from "../../../lib/problem-notice";
import { districtOptions } from "../../regions";
export function DistrictField({
  cityCode,
  value,
  onChange,
  filter = false,
}: {
  cityCode: string;
  value: string;
  onChange: (v: string) => void;
  filter?: boolean;
}): ReactElement {
  const districts = useQuery({ ...districtOptions(cityCode), enabled: Boolean(cityCode) });
  if (cityCode && districts.isPending) return <Skeleton className="h-10 w-36" />;
  if (districts.isError)
    return <ProblemNotice error={districts.error} onRetry={() => void districts.refetch()} />;
  return (
    <CatalogSelect
      label="行政区"
      value={value}
      disabled={!cityCode}
      onChange={onChange}
      options={[
        { value: "", label: filter ? "全部行政区" : "请选择行政区" },
        ...(districts.data ?? []).flatMap((d) =>
          d.id ? [{ value: d.id, label: d.name ?? d.code ?? d.id }] : [],
        ),
      ]}
    />
  );
}

import { Skeleton } from "@student-union/ui";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { cityOptions } from "../features/regions";
import { CatalogSelect } from "./catalog-select";
import { ProblemNotice } from "./problem-notice";

export function CatalogCityField({
  value,
  onChange,
  filter = false,
  locked = false,
  emptyLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  filter?: boolean;
  locked?: boolean;
  emptyLabel?: string;
}): ReactElement {
  const cities = useQuery(cityOptions());
  if (cities.isPending) return <Skeleton className="h-10 w-36" />;
  if (cities.isError)
    return <ProblemNotice error={cities.error} onRetry={() => void cities.refetch()} />;
  const choices = cities.data.flatMap((c) =>
    c.code ? [{ value: c.code, label: c.name ?? c.code }] : [],
  );
  if (value && !choices.some((c) => c.value === value)) choices.push({ value, label: value });
  return (
    <CatalogSelect
      label={filter ? "城市筛选" : "所属城市"}
      value={value}
      disabled={locked}
      onChange={onChange}
      options={[
        { value: "", label: emptyLabel ?? (filter ? "全部城市" : "请选择城市") },
        ...choices,
      ]}
    />
  );
}

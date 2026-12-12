import type { components } from "@student-union/api-client";
import { Button } from "@student-union/ui";
import { useForm } from "@tanstack/react-form";
import type { ReactElement } from "react";
import { availabilityLabels, type GarageSearch } from "../schemas/browse";
import { FilterOptions } from "./filter-options";

interface AdvancedFiltersProps {
  search: GarageSearch;
  districts: { value: string; label: string }[];
  groups: NonNullable<components["schemas"]["ListingFiltersResponse"]["groups"]>;
  onApply: (search: GarageSearch) => void;
}

export function AdvancedFilters({
  search,
  districts,
  groups,
  onApply,
}: AdvancedFiltersProps): ReactElement {
  const form = useForm({
    defaultValues: search,
    onSubmit: ({ value }) => onApply({ ...value, page: 0 }),
  });
  return (
    <form
      className="grid min-h-0 gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="districtId">
        {(field) => (
          <FilterOptions
            title="行政区"
            options={districts}
            selected={[field.state.value ?? ""]}
            onSelect={(value) => field.handleChange(value || undefined)}
          />
        )}
      </form.Field>
      <form.Field name="availability">
        {(field) => (
          <FilterOptions
            title="营业状态"
            options={[
              { value: "", label: "全部状态" },
              ...Object.entries(availabilityLabels).map(([value, label]) => ({ value, label })),
            ]}
            selected={[field.state.value ?? ""]}
            onSelect={(value) =>
              field.handleChange(
                value === "OPEN" || value === "RESTING" || value === "UNKNOWN" ? value : undefined,
              )
            }
          />
        )}
      </form.Field>
      {groups.length > 0 && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          同组标签匹配任一项（OR），不同组需同时满足（AND）。
        </p>
      )}
      <form.Field name="tagIds">
        {(field) => (
          <div className="grid gap-4">
            {groups.map((group) => {
              const options = (group.tags ?? []).flatMap((tag) =>
                tag.id && tag.name ? [{ value: tag.id, label: tag.name }] : [],
              );
              const chosen = field.state.value ?? [];
              if (!options.length) return null;
              return (
                <FilterOptions
                  key={group.id ?? group.code ?? group.name}
                  title={group.name ?? "标签"}
                  options={group.multiSelect ? options : [{ value: "", label: "不限" }, ...options]}
                  selected={
                    !group.multiSelect && !options.some((tag) => chosen.includes(tag.value))
                      ? [...chosen, ""]
                      : chosen
                  }
                  multiple={group.multiSelect}
                  onSelect={(id) => {
                    const keep = chosen.filter((tagId) =>
                      group.multiSelect
                        ? tagId !== id
                        : !options.some((tag) => tag.value === tagId),
                    );
                    field.handleChange(id && !chosen.includes(id) ? [...keep, id].sort() : keep);
                  }}
                />
              );
            })}
          </div>
        )}
      </form.Field>
      {/* 手势安全区已由抽屉预留，吸底行只需覆盖滚动区域的内边距。 */}
      <div className="sticky -bottom-(--surface-padding) -mx-(--surface-padding) -mb-(--surface-padding) grid grid-cols-2 gap-3 bg-popover/95 px-(--surface-padding) pt-3 pb-(--surface-padding) backdrop-blur-xl">
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          onClick={() => onApply({ sort: "TIME_DESC", page: 0, size: search.size })}
        >
          重置
        </Button>
        <Button type="submit" className="min-h-11">
          应用筛选
        </Button>
      </div>
    </form>
  );
}

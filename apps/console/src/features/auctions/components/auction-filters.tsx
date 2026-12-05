import { Button, Card } from "antd";
import type { ReactElement } from "react";
import { z } from "zod";
import { selectOptions } from "../../../lib/catalog-select";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { utcInput, utcIso, utcValue } from "../../../lib/utc-input";
import { type AuctionSearch, auctionSearch, statusLabels } from "../schemas/search";

const time = utcInput.or(z.literal(""));
const schema = z
  .object({ status: z.string(), from: time, to: time })
  .refine(({ from, to }) => !from || !to || Date.parse(`${from}Z`) < Date.parse(`${to}Z`), {
    path: ["to"],
    message: "创建时间上界必须晚于下界",
  });

export function AuctionFilters({
  search,
  onChange,
}: {
  search: AuctionSearch;
  onChange: (next: AuctionSearch) => void;
}): ReactElement {
  const form = useEditorForm({
    defaultValues: {
      status: String(search.status ?? ""),
      from: utcValue(search.from),
      to: utcValue(search.to),
    },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) =>
      onChange(
        auctionSearch.parse({
          status: value.status,
          from: value.from ? utcIso(value.from) : undefined,
          to: value.to ? utcIso(value.to) : undefined,
          page: 0,
          size: search.size,
        }),
      ),
  });

  return (
    <Card size="small">
      <form
        aria-label="筛选竞拍场次"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.AppField name="status">
          {(f) => (
            <f.SelectControl label="场次状态" options={selectOptions(statusLabels, "全部状态")} />
          )}
        </form.AppField>
        <form.AppField name="from">
          {(f) => <f.DateControl label="创建时间起（UTC，含）" timeZone="UTC" />}
        </form.AppField>
        <form.AppField name="to">
          {(f) => <f.DateControl label="创建时间止（UTC，不含）" timeZone="UTC" />}
        </form.AppField>
        <div className="flex items-end gap-2">
          <Button htmlType="submit" autoInsertSpace={false}>
            筛选
          </Button>
          <Button
            type="text"
            htmlType="button"
            autoInsertSpace={false}
            onClick={() => {
              form.reset({ status: "", from: "", to: "" });
              onChange(auctionSearch.parse({}));
            }}
          >
            清空筛选
          </Button>
        </div>
      </form>
    </Card>
  );
}

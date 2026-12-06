import { Button, Card } from "antd";
import type { ReactElement } from "react";
import { z } from "zod";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { type QualificationSearch, qualificationSearch } from "../schemas/search";

const fields = [
  ["q", "关键词", "会员用户名、昵称或场次名称"],
  ["userId", "会员 UUID", undefined],
  ["auctionId", "场次 UUID", undefined],
  ["qualificationCode", "资格编码", undefined],
] as const;
const id = z
  .string()
  .trim()
  .pipe(z.guid("请输入有效的 UUID").or(z.literal("")));

export function QualificationFilters({
  search,
  onChange,
}: {
  search: QualificationSearch;
  onChange: (next: QualificationSearch) => void;
}): ReactElement {
  const form = useEditorForm({
    defaultValues: {
      q: search.q ?? "",
      userId: search.userId ?? "",
      auctionId: search.auctionId ?? "",
      qualificationCode: search.qualificationCode ?? "",
    },
    validators: {
      onSubmit: z.object({
        q: z.string(),
        userId: id,
        auctionId: id,
        qualificationCode: z.string(),
      }),
    },
    onSubmit: ({ value }) =>
      onChange(
        qualificationSearch.parse({
          ...value,
          q: value.q.trim(),
          userId: value.userId.trim(),
          auctionId: value.auctionId.trim(),
          page: 0,
          size: search.size,
        }),
      ),
  });

  return (
    <Card size="small">
      <form
        aria-label="筛选中标资格"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        {fields.map(([name, label, placeholder]) => (
          <form.AppField key={name} name={name}>
            {(f) => <f.TextControl label={label} {...(placeholder ? { placeholder } : {})} />}
          </form.AppField>
        ))}
        <div className="flex items-end gap-2">
          <Button type="primary" htmlType="submit" autoInsertSpace={false}>
            筛选
          </Button>
          <Button
            type="text"
            htmlType="button"
            autoInsertSpace={false}
            onClick={() => {
              form.reset({ q: "", auctionId: "", userId: "", qualificationCode: "" });
              onChange(qualificationSearch.parse({}));
            }}
          >
            清空筛选
          </Button>
        </div>
      </form>
    </Card>
  );
}

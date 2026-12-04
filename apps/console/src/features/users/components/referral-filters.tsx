import { Button } from "@student-union/ui";
import type { ReactElement } from "react";
import { z } from "zod";
import { selectOptions } from "../../../lib/catalog-select";
import { useEditorForm } from "../../../lib/forms/editor-form";
import {
  type ReferralSearch,
  referralIdField,
  referralLabels,
  referralSearch,
} from "../schemas/search";

export function ReferralFilters({
  search,
  onChange,
}: {
  search: ReferralSearch;
  onChange: (v: ReferralSearch) => void;
}): ReactElement {
  const form = useEditorForm({
    defaultValues: {
      inviterUserId: search.inviterUserId ?? "",
      inviteeUserId: search.inviteeUserId ?? "",
      status: String(search.status ?? ""),
    },
    validators: {
      onSubmit: z.object({
        inviterUserId: referralIdField,
        inviteeUserId: referralIdField,
        status: z.string(),
      }),
    },
    onSubmit: ({ value }) =>
      onChange(referralSearch.parse({ ...value, page: 0, size: search.size })),
  });
  return (
    <form
      className="grid gap-3 rounded-xl border bg-card p-3 sm:grid-cols-2 lg:grid-cols-4"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="inviterUserId">
        {(f) => <f.TextControl label="邀请人 ID" />}
      </form.AppField>
      <form.AppField name="inviteeUserId">
        {(f) => <f.TextControl label="受邀人 ID" />}
      </form.AppField>
      <form.AppField name="status">
        {(f) => (
          <f.SelectControl label="邀请状态" options={selectOptions(referralLabels, "全部状态")} />
        )}
      </form.AppField>
      <div className="flex items-end gap-2">
        <Button type="submit">筛选</Button>
        <Button
          variant="ghost"
          type="button"
          onClick={() => {
            form.reset({ inviterUserId: "", inviteeUserId: "", status: "" });
            onChange(referralSearch.parse({}));
          }}
        >
          清空筛选
        </Button>
      </div>
    </form>
  );
}

import { getRouteApi } from "@tanstack/react-router";
import { Button } from "antd";
import type { ReactElement } from "react";
import { useEditorForm } from "../../../lib/forms/editor-form";
import { eventSearch, eventStates } from "../schemas/search";

const route = getRouteApi("/admin/ops/events");

export function EventFilters(): ReactElement {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const form = useEditorForm({
    defaultValues: {
      status: String(search.status ?? ""),
      eventType: search.eventType ?? "",
      listenerId: search.listenerId ?? "",
    },
    onSubmit: ({ value }) => {
      void navigate({ search: eventSearch.parse({ ...value, page: 0, size: search.size }) });
    },
  });

  return (
    <form
      className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4"
      aria-label="筛选事件投递"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="status">
        {(f) => (
          <f.SelectControl
            label="投递状态"
            options={[
              { value: "", label: "全部状态" },
              ...eventStates.map((value) => ({ value, label: value })),
            ]}
          />
        )}
      </form.AppField>
      <form.AppField name="eventType">{(f) => <f.TextControl label="事件类型" />}</form.AppField>
      <form.AppField name="listenerId">{(f) => <f.TextControl label="监听器 ID" />}</form.AppField>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="text"
          htmlType="button"
          autoInsertSpace={false}
          onClick={() => {
            form.reset({ status: "", eventType: "", listenerId: "" });
            void navigate({ search: {} });
          }}
        >
          清空筛选
        </Button>
        <Button type="primary" htmlType="submit" autoInsertSpace={false}>
          筛选
        </Button>
      </div>
    </form>
  );
}

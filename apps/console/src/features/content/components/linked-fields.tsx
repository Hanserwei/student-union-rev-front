import { FieldError } from "@student-union/ui";
import { Link2 } from "lucide-react";
import type { ReactElement } from "react";
import { errorText } from "../../../lib/forms/field-errors";
import { RepeatableItemCard } from "../../../lib/forms/repeatable-item-card";
import { RepeatableSection } from "../../../lib/forms/repeatable-section";
import type { DraftForm } from "./use-draft-form";

interface Props {
  form: DraftForm;
  name: "externalLinks" | "links";
}
export function LinkedFields({ form, name }: Props): ReactElement {
  return (
    <form.Field name={name} mode="array">
      {(array) => (
        <RepeatableSection
          title="外部链接"
          description="仅支持 https:// 外链，前台将以安全新窗口打开。"
          icon={<Link2 className="size-4" />}
          count={array.state.value.length}
          addLabel="添加外链"
          emptyText="尚未添加外部链接。"
          onAdd={() => array.pushValue({ key: crypto.randomUUID(), label: "", url: "" })}
          error={<FieldError>{errorText(array.state.meta.errors)}</FieldError>}
        >
          {array.state.value.map((row, i) => (
            <form.Subscribe key={row.key} selector={(s) => s.values[name][i]}>
              {(current) => {
                const entry = current ?? row;
                return (
                  <RepeatableItemCard
                    index={i}
                    summary={
                      entry.label.trim() || (
                        <span className="font-normal text-muted-foreground">未命名链接</span>
                      )
                    }
                    removeLabel={`移除链接 ${i + 1}`}
                    onRemove={() => array.removeValue(i)}
                  >
                    <div className="grid gap-3 sm:grid-cols-3">
                      <form.AppField name={`${name}[${i}].label`}>
                        {(f) => (
                          <f.TextControl label={`链接名称 ${i + 1}`} placeholder="例如：活动详情" />
                        )}
                      </form.AppField>
                      <form.AppField name={`${name}[${i}].url`}>
                        {(f) => (
                          <f.TextControl
                            className="sm:col-span-2"
                            label={`HTTPS 链接 ${i + 1}`}
                            type="url"
                            placeholder="https://example.com/..."
                          />
                        )}
                      </form.AppField>
                    </div>
                  </RepeatableItemCard>
                );
              }}
            </form.Subscribe>
          ))}
        </RepeatableSection>
      )}
    </form.Field>
  );
}

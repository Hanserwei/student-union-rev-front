import { ListChecks, ShieldCheck, Star } from "lucide-react";
import type { ReactElement } from "react";
import { type ActiveField, fieldLabels } from "./report-fields";

const groups = [
  { title: "体验记录", icon: null, key: "text" },
  { title: "现场信息", icon: ListChecks, key: "details" },
  { title: "体验评分", icon: Star, key: "ratings" },
  { title: "发布与核验", icon: ShieldCheck, key: "privacy" },
] as const;

function groupKey(field: ActiveField): (typeof groups)[number]["key"] {
  switch (field.inputType) {
    case "textarea":
      return "text";
    case "rating":
      return "ratings";
    case "switch":
    case "image-list":
      return "privacy";
    default:
      return "details";
  }
}

interface ReportSectionsProps {
  disabled: boolean;
  fields: readonly ActiveField[];
  children: (field: ActiveField) => ReactElement;
}

/** 按控件用途分组，组内沿用字典顺序，缺少整组选项时不留空标题。 */
export function ReportSections({ fields, disabled, children }: ReportSectionsProps): ReactElement {
  return (
    <>
      {groups.map(({ title, icon: Icon, key }) => {
        const items = fields.filter((field) => groupKey(field) === key);
        if (!items.length) return null;
        return (
          <section key={key} className="min-w-0 space-y-2.5">
            {Icon && (
              <h2 className="flex items-center gap-2 px-1 text-base font-semibold">
                <Icon size={17} className="text-primary" aria-hidden />
                {title}
              </h2>
            )}
            <div className="divide-y divide-border/60 rounded-2xl bg-surface-subtle px-4">
              {items.map((spec) => (
                <div key={spec.name} className="py-4">
                  <fieldset disabled={disabled} className="min-w-0 space-y-2.5">
                    <legend className="mb-2 text-sm font-semibold">
                      {fieldLabels[spec.name]}
                      {spec.required && (
                        <span className="ml-2 text-xs font-medium text-primary">必填</span>
                      )}
                    </legend>
                    {children(spec)}
                  </fieldset>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}

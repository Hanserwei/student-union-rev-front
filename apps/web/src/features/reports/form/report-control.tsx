import { Button, Input, Switch, Textarea } from "@student-union/ui";
import type { ReactElement } from "react";
import { type ActiveField, charCount, fieldLabels, type ReportValues } from "./report-fields";
import { ServiceItemsInput } from "./service-items-input";

type Value = ReportValues[Exclude<keyof ReportValues, "evidences">];

interface ReportControlProps {
  spec: ActiveField;
  member: boolean;
  value: Value;
  invalid: boolean;
  change: (value: Value) => void;
  blur: () => void;
}

export function ReportControl({
  spec,
  member,
  value,
  change,
  invalid,
  blur,
}: ReportControlProps): ReactElement | null {
  const id = `report-${spec.name}`;
  const accessible = {
    id,
    "aria-label": fieldLabels[spec.name],
    "aria-invalid": invalid,
    "aria-describedby": invalid ? `${id}-error` : undefined,
    onBlur: blur,
  };
  const suggestions = spec.suggestions ?? [];
  switch (spec.inputType) {
    case "select":
      return (
        <select
          {...accessible}
          className="min-h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-base"
          value={String(value)}
          onChange={(e) => change(e.target.value)}
        >
          <option value="">请选择成年年龄区间</option>
          {suggestions.map((label) => (
            <option key={label} value={label}>
              {label}
            </option>
          ))}
        </select>
      );
    case "textarea":
      return (
        <>
          <Textarea
            {...accessible}
            rows={5}
            value={String(value)}
            onChange={(e) => change(e.target.value)}
          />
          <p className="text-end text-xs tabular-nums text-muted-foreground">
            {charCount(String(value))}
            {spec.maxLength != null && ` / ${spec.maxLength}`} 字
          </p>
        </>
      );
    case "text":
      return (
        <>
          <Input {...accessible} value={String(value)} onChange={(e) => change(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            {suggestions.map((label) => (
              <Button
                type="button"
                key={label}
                variant="outline"
                aria-pressed={value === label}
                className="min-h-11 min-w-11 max-w-full whitespace-normal rounded-full wrap-anywhere aria-pressed:border-primary aria-pressed:text-primary"
                onClick={() => change(label)}
              >
                {label}
              </Button>
            ))}
          </div>
        </>
      );
    case "rating":
      return (
        <>
          <fieldset aria-label={fieldLabels[spec.name]} className="flex flex-wrap gap-2">
            {suggestions.map((label, i) => (
              <Button
                type="button"
                key={label}
                variant={value === i + 1 ? "default" : "outline"}
                aria-label={`${i + 1} 分 · ${label}`}
                aria-pressed={value === i + 1}
                className="min-h-11 min-w-11 tabular-nums"
                onClick={() => change(i + 1)}
              >
                {i + 1}
              </Button>
            ))}
          </fieldset>
          {typeof value === "number" && value > 0 && (
            <p role="status" className="text-sm text-muted-foreground">
              {suggestions[value - 1]}
            </p>
          )}
        </>
      );
    case "text-list":
      return Array.isArray(value) ? (
        <ServiceItemsInput field={spec} selected={value} change={change} />
      ) : null;
    case "switch":
      return member ? (
        <div className="flex items-center gap-2">
          <Switch {...accessible} checked={Boolean(value)} onCheckedChange={change} />
          <span className="text-sm text-muted-foreground">
            {value ? "公开报告将隐藏作者昵称" : "公开报告将展示作者昵称"}
          </span>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          游客投稿默认匿名发布，登录后提交可累积积分与信誉。
        </p>
      );
    default:
      return null;
  }
}

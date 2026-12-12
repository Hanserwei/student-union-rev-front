import { Button, Input, Select, Switch, Textarea } from "@student-union/ui";
import type { ReactElement } from "react";
import { type ActiveField, charCount, fieldLabels, type ReportValues } from "./report-fields";
import { choiceStyle, controlStyle } from "./report-styles";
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
        <Select
          {...accessible}
          className={controlStyle}
          value={String(value)}
          onValueChange={change}
          placeholder="请选择成年年龄区间"
          options={[
            { value: "", label: "请选择成年年龄区间" },
            ...suggestions.map((label) => ({ label, value: label })),
          ]}
        />
      );
    case "textarea":
      return (
        <>
          <Textarea
            {...accessible}
            className={`${controlStyle} leading-relaxed`}
            placeholder="写下实际体验和印象深刻的细节"
            rows={5}
            value={String(value)}
            onChange={(e) => change(e.target.value)}
          />
          <p className="flex flex-wrap justify-between gap-2 text-xs tabular-nums text-muted-foreground">
            {spec.minLength != null && <span>至少 {spec.minLength} 字</span>}
            <span className="ml-auto">
              {charCount(String(value))}
              {spec.maxLength != null && ` / ${spec.maxLength}`} 字
            </span>
          </p>
        </>
      );
    case "text":
      return (
        <>
          <Input
            {...accessible}
            className={controlStyle}
            placeholder={`输入${fieldLabels[spec.name]}`}
            value={String(value)}
            onChange={(e) => change(e.target.value)}
          />
          <div className="flex flex-wrap gap-2 empty:hidden">
            {suggestions.map((label) => (
              <Button
                type="button"
                key={label}
                variant="ghost"
                aria-pressed={value === label}
                className={choiceStyle}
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
          <fieldset aria-label={fieldLabels[spec.name]} className="flex min-w-0 flex-wrap gap-2">
            {suggestions.map((label, i) => (
              <Button
                type="button"
                key={label}
                variant="ghost"
                aria-label={`${i + 1} 分 · ${label}`}
                aria-pressed={value === i + 1}
                className="min-h-11 min-w-11 flex-1 rounded-full bg-card px-2 text-base font-semibold tabular-nums aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                onClick={() => change(i + 1)}
              >
                {i + 1}
              </Button>
            ))}
          </fieldset>
          {typeof value === "number" && value > 0 && (
            <p role="status" className="text-sm font-medium text-primary">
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

import { Button, FieldError, Input } from "@student-union/ui";
import { type ReactElement, useState } from "react";
import { type ActiveField, textError } from "./report-fields";
import { choiceStyle, controlStyle } from "./report-styles";

interface ServiceItemsInputProps {
  field: ActiveField;
  selected: string[];
  change: (items: string[]) => void;
}

export function ServiceItemsInput({
  field,
  selected,
  change,
}: ServiceItemsInputProps): ReactElement {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const choices = Array.from(new Set([...(field.suggestions ?? []), ...selected]));
  function add(item: string): void {
    const text = item.trim();
    let issue = text ? textError(text, field) : "请输入项目名称。";
    if (selected.includes(text)) issue = "已添加此项目。";
    if (field.maxItems != null && selected.length >= field.maxItems)
      issue = `最多可添加 ${field.maxItems} 项。`;
    if (issue) {
      setError(issue);
      return;
    }
    change([...selected, text]);
    setDraft("");
    setError("");
  }
  return (
    <div className="grid gap-2">
      {choices.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {choices.map((text) => (
            <Button
              type="button"
              key={text}
              variant="ghost"
              aria-pressed={selected.includes(text)}
              className={choiceStyle}
              onClick={() => {
                if (selected.includes(text)) {
                  change(selected.filter((item) => item !== text));
                  setError("");
                } else add(text);
              }}
            >
              {text}
            </Button>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Input
          className={controlStyle}
          value={draft}
          aria-label="自定义服务项目"
          placeholder="输入自定义项目"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              add(draft);
            }
          }}
        />
        <Button
          type="button"
          variant="ghost"
          className="rounded-full bg-primary-soft px-3 text-primary-soft-foreground"
          onClick={() => add(draft)}
        >
          添加项目
        </Button>
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

import { Button, FieldError, Input, Label } from "@student-union/ui";
import { Eye, EyeOff } from "lucide-react";
import { type ReactElement, useId, useState } from "react";
import { issueText } from "./field-issues";

interface AccountInputProps {
  label: string;
  autoComplete: string;
  password?: boolean;
  hint?: string;
  field: {
    name: string;
    state: { value: string; meta: { errors: readonly unknown[] } };
    handleChange: (value: string) => void;
    handleBlur: () => void;
  };
}

export function AccountInput({
  label,
  autoComplete,
  password,
  field,
  hint,
}: AccountInputProps): ReactElement {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const issues = issueText(field.state.meta.errors);
  return (
    <div className="grid min-w-0 gap-2">
      <Label className="px-1" htmlFor={id}>
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          name={field.name}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          type={password && !visible ? "password" : "text"}
          className={`min-h-12 rounded-xl border-transparent bg-surface-subtle px-4 text-base hover:border-input aria-invalid:bg-destructive-soft md:min-h-12 md:text-base ${password ? "pr-12" : ""}`}
          value={field.state.value}
          aria-invalid={Boolean(issues)}
          aria-describedby={issues ? `${id}-error` : hint ? `${id}-hint` : undefined}
          onBlur={field.handleBlur}
          onChange={(event) => field.handleChange(event.target.value)}
        />
        {password && (
          <Button
            variant="ghost"
            size="icon"
            type="button"
            className="absolute inset-y-0 right-0.5 my-auto min-h-11 min-w-11 text-muted-foreground"
            aria-label={(visible ? "隐藏" : "显示") + label}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </Button>
        )}
      </div>
      {issues ? (
        <FieldError className="px-1" id={`${id}-error`}>
          {issues}
        </FieldError>
      ) : hint ? (
        <p className="px-1 text-xs text-muted-foreground tabular-nums" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

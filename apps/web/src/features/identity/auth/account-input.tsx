import { Button, FieldError, Input, Label } from "@student-union/ui";
import { Eye, EyeOff } from "lucide-react";
import { type ReactElement, useId, useState } from "react";
import { issueText } from "./field-issues";

interface AccountInputProps {
  label: string;
  autoComplete: string;
  password?: boolean;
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
}: AccountInputProps): ReactElement {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const issues = issueText(field.state.meta.errors);
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          name={field.name}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          type={password && !visible ? "password" : "text"}
          className={password ? "pr-12" : ""}
          value={field.state.value}
          aria-invalid={Boolean(issues)}
          aria-describedby={issues ? `${id}-error` : undefined}
          onBlur={field.handleBlur}
          onChange={(event) => field.handleChange(event.target.value)}
        />
        {password && (
          <Button
            variant="ghost"
            size="icon"
            type="button"
            className="absolute inset-y-0 right-0 min-h-11 min-w-11"
            aria-label={(visible ? "隐藏" : "显示") + label}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </Button>
        )}
      </div>
      {issues && <FieldError id={`${id}-error`}>{issues}</FieldError>}
    </div>
  );
}

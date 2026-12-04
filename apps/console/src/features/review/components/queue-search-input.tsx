import { Button, Input } from "@student-union/ui";
import { type ReactElement, useId } from "react";

interface SearchInputProps {
  label: string;
  value: string | undefined;
  onSubmit: (value: string | undefined) => void;
  uuid?: boolean;
}
export function QueueSearchInput({ label, value, onSubmit, uuid }: SearchInputProps): ReactElement {
  const id = useId();
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const value = new FormData(e.currentTarget).get("q");
        onSubmit(typeof value === "string" && value.trim() ? value.trim() : undefined);
      }}
    >
      <div className="grid gap-1">
        <label htmlFor={id} className="text-xs text-muted-foreground">
          {label}
        </label>
        <Input
          id={id}
          key={value ?? ""}
          name="q"
          defaultValue={value ?? ""}
          className="h-9"
          pattern={uuid ? "[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}" : undefined}
          title={uuid ? "请输入完整的档案 UUID" : undefined}
        />
      </div>
      <Button type="submit" variant="outline">
        查询
      </Button>
    </form>
  );
}

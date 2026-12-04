import { Button, DropdownMenu, type DropdownMenuItem } from "@student-union/ui";
import { Ellipsis } from "lucide-react";
import type { ReactElement } from "react";

interface RowActionsProps {
  label: string;
  disabled?: boolean;
  items: readonly DropdownMenuItem[];
}

export function RowActions({ label, disabled, items }: RowActionsProps): ReactElement | null {
  const [first] = items;
  if (!first) return null;
  if (items.length === 1)
    return (
      <Button
        size="sm"
        variant="outline"
        disabled={disabled || first.disabled}
        onClick={first.onClick}
      >
        {first.label}
      </Button>
    );
  return (
    <DropdownMenu
      trigger={
        <Button size="icon" variant="ghost" disabled={disabled} aria-label={`${label}的更多操作`}>
          <Ellipsis size={16} aria-hidden />
        </Button>
      }
      items={items}
    />
  );
}

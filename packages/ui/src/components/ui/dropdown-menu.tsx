import { Menu } from "@base-ui/react/menu";
import { Fragment, type ReactElement } from "react";
import { popupStyle } from "../../lib/control-styles";
import type { DropdownMenuProps } from "../../lib/overlay-props";
import { cn } from "../../lib/utils";

/** 将相关操作收纳于具名按钮下，方向键移动焦点，Escape 关闭菜单。 */
export function DropdownMenu({ trigger, items }: DropdownMenuProps): ReactElement {
  return (
    <Menu.Root>
      <Menu.Trigger render={trigger} />
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={5} collisionPadding={8} className="z-70">
          <Menu.Popup
            data-slot="dropdown-menu"
            className={cn(
              popupStyle,
              "scrollbar-thin min-w-36 max-w-(--available-width) max-h-(--available-height) overflow-y-auto p-1",
            )}
          >
            {items.map((item) => (
              <Fragment key={item.label}>
                {item.separatorBefore && <Menu.Separator className="mx-1 my-1 h-px bg-border/70" />}
                <Menu.Item
                  label={item.label}
                  onClick={item.onClick}
                  disabled={item.disabled}
                  className={cn(
                    "flex min-h-11 cursor-default items-center gap-2 rounded-md px-3 py-1.5 text-sm outline-none data-highlighted:bg-accent data-disabled:opacity-45 md:min-h-(--control-height)",
                    item.destructive &&
                      "text-destructive data-highlighted:bg-destructive-soft data-highlighted:text-destructive-soft-foreground",
                  )}
                >
                  {item.icon && (
                    <span aria-hidden className="[&>svg]:size-4">
                      {item.icon}
                    </span>
                  )}
                  {item.label}
                </Menu.Item>
              </Fragment>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

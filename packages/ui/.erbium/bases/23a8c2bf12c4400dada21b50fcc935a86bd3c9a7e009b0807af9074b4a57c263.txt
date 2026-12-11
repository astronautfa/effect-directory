import { ContextMenu as ContextMenuPrimitive } from "@base-ui/react/context-menu";

import { cn } from "@effect-directory/ui/lib/erbium-utils";
import { MenuPopup, MenuSearchProvider } from "@effect-directory/ui/components/menu";
import type { MenuPopupProps } from "@effect-directory/ui/components/menu";

/* A menu opened by right-click or long-press. Its rows are the shared parts in `menu.tsx`. */

const ContextMenu = ({
  searchable = false,
  ...props
}: ContextMenuPrimitive.Root.Props & {
  /** Filter the actions with a search field. */
  searchable?: boolean;
}) => {
  const menu = (
    <ContextMenuPrimitive.Root data-slot="context-menu" {...props} />
  );

  return searchable ? <MenuSearchProvider>{menu}</MenuSearchProvider> : menu;
};

const ContextMenuTrigger = ({
  className,
  ...props
}: ContextMenuPrimitive.Trigger.Props) => (
  <ContextMenuPrimitive.Trigger
    data-slot="context-menu-trigger"
    className={cn("select-none", className)}
    {...props}
  />
);

// Base UI's context menu positioner is its menu positioner, so the popup is shared.
const ContextMenuContent = ({
  align = "center",
  side = "bottom",
  sideOffset = 4,
  ...props
}: MenuPopupProps) => (
  <MenuPopup
    data-slot="context-menu-content"
    align={align}
    side={side}
    sideOffset={sideOffset}
    {...props}
  />
);

export { ContextMenu, ContextMenuContent, ContextMenuTrigger };

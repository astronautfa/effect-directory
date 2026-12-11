import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import * as React from "react";

import {
  menuChoiceIndicatorClassName,
  menuChoiceItemClassName,
  menuEmptyClassName,
  menuItemClassName,
  menuLabelClassName,
  menuListClassName,
  menuPopupClassName,
  menuPositionerClassName,
  menuSubTriggerClassName,
} from "@effect-directory/ui/lib/classes/menu";
import { searchInputClassName } from "@effect-directory/ui/lib/classes/menu-search";
import { linkAttributes } from "@effect-directory/ui/lib/external-link";
import { focusSearchInput } from "@effect-directory/ui/lib/focus-search-input";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import { Button } from "@effect-directory/ui/components/button";
import { Icon } from "@effect-directory/ui/components/icon";
import { Kbd } from "@effect-directory/ui/components/kbd";
import { ScrollArea } from "@effect-directory/ui/components/scroll-area";
import { Separator } from "@effect-directory/ui/components/separator";
import { CheckboxStateIcon, RotatingChevron } from "@effect-directory/ui/components/stateful-icon";

/*
 * A menu of actions opened from a button, and the parts inside every menu. The context menu and
 * the menubar are Base UI menus too, so they reuse these rows, groups, submenus and search and
 * add only their own root, trigger and content.
 */

const MenuSearchContext = React.createContext<(() => void) | null>(null);

/**
 * Base UI's `Menu.FilterProvider`, holding the query so the search clear can empty it. Base UI's
 * clear also focuses the field, which raises the on-screen keyboard after a tap; with a mouse, the
 * popup already keeps focus in the field.
 */
const MenuSearchProvider = ({ children }: { children: React.ReactNode }) => {
  const [query, setQuery] = React.useState("");

  const clear = React.useCallback(() => {
    setQuery("");
  }, []);

  return (
    <MenuSearchContext value={clear}>
      <MenuPrimitive.FilterProvider
        autoHighlight
        value={query}
        onValueChange={setQuery}
      >
        {children}
      </MenuPrimitive.FilterProvider>
    </MenuSearchContext>
  );
};

const MenuSearchClear = () => {
  const clear = React.use(MenuSearchContext);

  return (
    <MenuPrimitive.Clear
      aria-label="Clear search"
      render={<Button variant="ghost" size="icon-xs" />}
      onClick={(event) => {
        if (clear !== null) {
          event.preventBaseUIHandler();
          clear();
        }
      }}
    >
      <Icon name="x" aria-hidden="true" />
    </MenuPrimitive.Clear>
  );
};

/** Fixed flush header. Menu owns filtering, focus, and keyboard navigation. */
const MenuSearch = ({
  className,
  placeholder = "Search actions…",
  ...props
}: MenuPrimitive.Input.Props) => (
  <div data-slot="menu-search" className="shrink-0">
    <div
      className="flex embedded-input-row items-center"
      onPointerDown={(event) => {
        focusSearchInput(event.currentTarget, event);
      }}
    >
      <Icon
        name="search-01"
        aria-hidden="true"
        className="size-control-icon shrink-0 text-muted-foreground"
      />
      <MenuPrimitive.Input
        data-slot="menu-search-input"
        aria-label="Search actions"
        placeholder={placeholder}
        className={cn(searchInputClassName, className)}
        {...props}
      />
      <MenuSearchClear />
    </div>
    <Separator variant="full" />
  </div>
);

/**
 * The scrolling frame of a menu list. Only the list scrolls; search and other popup siblings stay
 * fixed. Wrap a Menu-based list part in it.
 *
 * The list is the only part that pads a menu: its 4px inset keeps rows off the popup's rounded
 * edge, and a separator's negative margin cancels it so lines run edge to edge.
 */
const MenuScroll = ({ children }: { children: React.ReactNode }) => (
  <ScrollArea
    className="flex max-h-72 min-h-0 flex-col overflow-hidden overscroll-contain"
    fade="vertical"
    scrollbar="thin"
    viewportClassName="min-h-0 max-h-72 flex-1 overflow-x-hidden! scroll-py-1"
  >
    {children}
  </ScrollArea>
);

const MenuList = ({
  className,
  children,
  ...props
}: MenuPrimitive.List.Props) => (
  <MenuScroll>
    <MenuPrimitive.List
      data-slot="menu-list"
      className={cn(menuListClassName, className)}
      {...props}
    >
      {children}
    </MenuPrimitive.List>
  </MenuScroll>
);

const MenuEmpty = ({
  className,
  children = "No actions found.",
  ...props
}: MenuPrimitive.Empty.Props) => (
  <MenuPrimitive.Empty
    data-slot="menu-empty"
    className={cn(menuEmptyClassName, className)}
    {...props}
  >
    {children}
  </MenuPrimitive.Empty>
);

type MenuPopupProps = MenuPrimitive.Popup.Props &
  Pick<
    MenuPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  > &
  Pick<MenuPrimitive.Portal.Props, "container">;

/**
 * The portalled, positioned surface of a menu. The menu, context menu and menubar render
 * their content with it, and so does a submenu.
 */
const MenuPopup = ({
  align,
  alignOffset,
  side,
  sideOffset,
  container,
  className,
  children,
  ...props
}: MenuPopupProps) => (
  <MenuPrimitive.Portal container={container}>
    <MenuPrimitive.Positioner
      className={menuPositionerClassName}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
    >
      <MenuPrimitive.Popup
        className={cn(menuPopupClassName, className)}
        {...props}
      >
        {children}
      </MenuPrimitive.Popup>
    </MenuPrimitive.Positioner>
  </MenuPrimitive.Portal>
);

const Menu = ({
  searchable = false,
  ...props
}: MenuPrimitive.Root.Props & {
  /** Filter the actions with a search field. */
  searchable?: boolean;
}) => {
  const menu = <MenuPrimitive.Root data-slot="menu" {...props} />;

  return searchable ? <MenuSearchProvider>{menu}</MenuSearchProvider> : menu;
};

const MenuTrigger = ({ className, ...props }: MenuPrimitive.Trigger.Props) => (
  <MenuPrimitive.Trigger
    data-slot="menu-trigger"
    className={cn("group/disclosure", className)}
    {...props}
  />
);

const MenuContent = ({
  align = "center",
  side = "bottom",
  sideOffset = 4,
  ...props
}: MenuPopupProps) => (
  <MenuPopup
    data-slot="menu-content"
    align={align}
    side={side}
    sideOffset={sideOffset}
    {...props}
  />
);

const MenuGroup = (props: MenuPrimitive.Group.Props) => (
  <MenuPrimitive.Group data-slot="menu-group" data-filter-section {...props} />
);

const MenuLabel = ({ className, ...props }: MenuPrimitive.GroupLabel.Props) => (
  <MenuPrimitive.GroupLabel
    data-slot="menu-label"
    className={cn(menuLabelClassName, className)}
    {...props}
  />
);

const MenuItem = ({
  className,
  variant = "default",
  ...props
}: MenuPrimitive.Item.Props & { variant?: "default" | "error" }) => (
  <MenuPrimitive.Item
    data-slot="menu-item"
    data-variant={variant}
    className={cn(menuItemClassName, className)}
    {...props}
  />
);

/** A row that navigates. Pass the link as `render` to keep the router's link behavior. */
const MenuLinkItem = ({
  className,
  ...props
}: MenuPrimitive.LinkItem.Props) => (
  <MenuPrimitive.LinkItem
    data-slot="menu-link-item"
    className={cn(menuItemClassName, className)}
    {...props}
    {...linkAttributes(props.href, props)}
  />
);

const MenuCheckboxItem = ({
  className,
  children,
  ...props
}: MenuPrimitive.CheckboxItem.Props) => (
  <MenuPrimitive.CheckboxItem
    data-slot="menu-checkbox-item"
    className={cn(menuChoiceItemClassName, className)}
    {...props}
  >
    <span className={menuChoiceIndicatorClassName}>
      <MenuPrimitive.CheckboxItemIndicator
        keepMounted
        className="group/check-indicator inline-grid"
      >
        <CheckboxStateIcon className="size-control-icon" />
      </MenuPrimitive.CheckboxItemIndicator>
    </span>
    {children}
  </MenuPrimitive.CheckboxItem>
);

/*
 * Upgrade note (Base UI after 1.9.0): the next release makes `Menu.RadioGroup` generic over its value
 * (mui/base-ui#6103), so `value` and `onValueChange` share one inferred type instead of `any`.
 * When the catalog's `@base-ui/react` moves past 1.9.0, make this wrapper generic too and pass
 * the type through, then delete this comment:
 *
 *   const MenuRadioGroup = <Value,>(props: MenuPrimitive.RadioGroup.Props<Value>) => (
 *     <MenuPrimitive.RadioGroup<Value> data-slot="menu-radio-group" data-filter-section {...props} />
 *   );
 *
 * Callers may then need their `onValueChange` parameter typed to match `value`; for a value that
 * can be cleared, that is `Value | null`, as the cascader's level group in
 * `packages/react/src/cascader/parts.tsx` needed. Run `vp check --no-fmt --no-lint` to find them.
 * The `base-ui-next` branch already has this change (commit 09fbe08e).
 */
const MenuRadioGroup = (props: MenuPrimitive.RadioGroup.Props) => (
  <MenuPrimitive.RadioGroup
    data-slot="menu-radio-group"
    data-filter-section
    {...props}
  />
);

const MenuRadioItem = ({
  className,
  children,
  ...props
}: MenuPrimitive.RadioItem.Props) => (
  <MenuPrimitive.RadioItem
    data-slot="menu-radio-item"
    className={cn(menuChoiceItemClassName, className)}
    {...props}
  >
    <span className={menuChoiceIndicatorClassName}>
      <MenuPrimitive.RadioItemIndicator>
        <Icon name="check" />
      </MenuPrimitive.RadioItemIndicator>
    </span>
    {children}
  </MenuPrimitive.RadioItem>
);

const MenuSeparator = ({
  className,
  ...props
}: MenuPrimitive.Separator.Props) => (
  <MenuPrimitive.Separator
    data-slot="menu-separator"
    className={cn("-mx-1 my-1", className)}
    render={<Separator />}
    {...props}
  />
);

const MenuShortcut = ({
  className,
  ...props
}: React.ComponentProps<typeof Kbd>) => (
  <Kbd
    data-slot="menu-shortcut"
    className={cn(
      "ms-auto group-hover/menu-item:text-accent-foreground group-focus/menu-item:text-accent-foreground",
      className
    )}
    {...props}
  />
);

const MenuSub = ({
  searchable = false,
  ...props
}: MenuPrimitive.SubmenuRoot.Props & {
  /** Filter the submenu's actions with a search field. */
  searchable?: boolean;
}) => {
  const menu = <MenuPrimitive.SubmenuRoot data-slot="menu-sub" {...props} />;

  return searchable ? <MenuSearchProvider>{menu}</MenuSearchProvider> : menu;
};

const MenuSubTrigger = ({
  className,
  children,
  ...props
}: MenuPrimitive.SubmenuTrigger.Props) => (
  <MenuPrimitive.SubmenuTrigger
    data-slot="menu-sub-trigger"
    className={cn(menuSubTriggerClassName, className)}
    {...props}
  >
    {children}
    <RotatingChevron direction="inline-end" className="ms-auto" />
  </MenuPrimitive.SubmenuTrigger>
);

// A submenu opens beside its trigger, its first row level with the trigger.
const MenuSubContent = ({
  align = "start",
  alignOffset = -5,
  side = "inline-end",
  sideOffset = 0,
  ...props
}: MenuPopupProps) => (
  <MenuPopup
    data-slot="menu-sub-content"
    align={align}
    alignOffset={alignOffset}
    side={side}
    sideOffset={sideOffset}
    {...props}
  />
);

export {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuEmpty,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuLinkItem,
  MenuList,
  MenuPopup,
  MenuRadioGroup,
  MenuRadioItem,
  MenuScroll,
  MenuSearch,
  MenuSearchProvider,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
};

export type { MenuPopupProps };

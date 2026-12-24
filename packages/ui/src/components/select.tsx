import { Select as SelectPrimitive } from "@base-ui/react/select";
import * as React from "react";

import { triggerVariants } from "@effect-directory/ui/lib/classes/control";
import { searchInputClassName } from "@effect-directory/ui/lib/classes/menu-search";
import { selectedItemClassName } from "@effect-directory/ui/lib/classes/selection";
import { focusSearchInput } from "@effect-directory/ui/lib/focus-search-input";
import { skeletonBlock } from "@effect-directory/ui/lib/skeleton-hints";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import { Button } from "@effect-directory/ui/components/button";
import { Icon } from "@effect-directory/ui/components/icon";
import { ScrollArea, scrollFadePaddingClassName } from "@effect-directory/ui/components/scroll-area";
import { Separator } from "@effect-directory/ui/components/separator";
import { RotatingChevron } from "@effect-directory/ui/components/stateful-icon";
import { Truncate } from "@effect-directory/ui/components/truncate";

/** Holds the filter query's reset while the select is searchable; `null` otherwise. */
const SelectSearchContext = React.createContext<(() => void) | null>(null);

/**
 * Base UI's `Select.FilterProvider`, holding the query so the search clear can empty it. Base UI's
 * clear also focuses the field, which raises the on-screen keyboard after a tap; with a mouse, the
 * popup already keeps focus in the field.
 */
const SelectSearchProvider = ({ children }: { children: React.ReactNode }) => {
  const [query, setQuery] = React.useState("");

  const clear = React.useCallback(() => {
    setQuery("");
  }, []);

  return (
    <SelectSearchContext value={clear}>
      <SelectPrimitive.FilterProvider
        autoHighlight
        value={query}
        onValueChange={setQuery}
      >
        {children}
      </SelectPrimitive.FilterProvider>
    </SelectSearchContext>
  );
};

const Select = <Value, Multiple extends boolean | undefined = false>({
  searchable = false,
  ...props
}: SelectPrimitive.Root.Props<Value, Multiple> & {
  /** Filter the items with a search field in the content. Add `SelectSearch` and `SelectList`. */
  searchable?: boolean;
}) => {
  const select = <SelectPrimitive.Root {...props} />;

  return searchable ? (
    <SelectSearchProvider>{select}</SelectSearchProvider>
  ) : (
    select
  );
};

const SelectGroup = ({ className, ...props }: SelectPrimitive.Group.Props) => (
  <SelectPrimitive.Group
    data-slot="select-group"
    className={cn(
      "flex scroll-my-1 flex-col gap-joined [[hidden]]:hidden",
      className
    )}
    {...props}
  />
);

const SelectValue = ({
  className,
  children,
  ...props
}: SelectPrimitive.Value.Props) => {
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Only plain text labels get the truncation wrapper; elements and render functions bring their own layout.
  const text = typeof children === "string" || typeof children === "number";

  if (children === undefined) {
    return (
      <SelectPrimitive.Value
        data-slot="select-value"
        render={<Truncate tooltip />}
        className={cn("min-w-0 flex-1 text-start", className)}
        {...props}
      />
    );
  }

  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      className={cn(
        "flex min-w-0 flex-1 items-center gap-tight text-start",
        className
      )}
      {...props}
    >
      {text ? <Truncate tooltip>{children}</Truncate> : children}
    </SelectPrimitive.Value>
  );
};

const SelectTrigger = ({
  className,
  size = "default",
  children,
  ...props
}: SelectPrimitive.Trigger.Props & {
  size?: "sm" | "default";
}) => (
  <SelectPrimitive.Trigger
    data-slot="select-trigger"
    {...skeletonBlock}
    data-size={size}
    className={cn(
      "group/select-trigger justify-between",
      triggerVariants({ size }),
      className
    )}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon
      render={
        <RotatingChevron className="pointer-events-none text-muted-foreground" />
      }
    />
  </SelectPrimitive.Trigger>
);

const SelectScrollUpButton = ({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpArrow>) => (
  <SelectPrimitive.ScrollUpArrow
    data-slot="select-scroll-up-button"
    className={cn(
      "top-0 z-10 flex w-full cursor-default items-center justify-center bg-surface-overlay py-1 [&_svg:not([class*='size-'])]:size-control-icon",
      className
    )}
    {...props}
  >
    <Icon name="chevron-up" />
  </SelectPrimitive.ScrollUpArrow>
);

const SelectScrollDownButton = ({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownArrow>) => (
  <SelectPrimitive.ScrollDownArrow
    data-slot="select-scroll-down-button"
    className={cn(
      "bottom-0 z-10 flex w-full cursor-default items-center justify-center bg-surface-overlay py-1 [&_svg:not([class*='size-'])]:size-control-icon",
      className
    )}
    {...props}
  >
    <Icon name="chevron-down" />
  </SelectPrimitive.ScrollDownArrow>
);

/**
 * The scrolling frame of the items. Only the list scrolls; a search field and other popup siblings
 * stay fixed. `SelectContent` adds it around its children, except in a searchable select, where
 * you place it after `SelectSearch`.
 */
const SelectList = ({
  children,
  className,
  ...props
}: SelectPrimitive.List.Props) => (
  <ScrollArea
    className="flex min-h-0 flex-1 flex-col overflow-hidden overscroll-contain"
    fade="vertical"
    scrollbar="thin"
    viewportClassName={cn(
      "min-h-0 flex-1 overflow-x-hidden!",
      scrollFadePaddingClassName
    )}
    viewportRole="listbox"
    viewportRender={<SelectPrimitive.List className={className} {...props} />}
    contentClassName="flex flex-col gap-joined p-1 in-data-has-overflow-y:pe-3"
  >
    {children}
  </ScrollArea>
);

const SelectSearchClear = () => {
  const clear = React.use(SelectSearchContext);

  return (
    <SelectPrimitive.Clear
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
    </SelectPrimitive.Clear>
  );
};

/** Fixed flush header. Select owns filtering, focus, and keyboard navigation. */
const SelectSearch = ({
  className,
  placeholder = "Search…",
  ...props
}: SelectPrimitive.Input.Props) => (
  <div data-slot="select-search" className="shrink-0">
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
      <SelectPrimitive.Input
        data-slot="select-search-input"
        placeholder={placeholder}
        className={cn(searchInputClassName, className)}
        {...props}
      />
      <SelectSearchClear />
    </div>
    <Separator variant="full" />
  </div>
);

/** Shown when no item matches the query. */
const SelectEmpty = ({ className, ...props }: SelectPrimitive.Empty.Props) => (
  <SelectPrimitive.Empty
    data-slot="select-empty"
    className={cn(
      "w-full text-center text-control text-muted-foreground not-empty:py-2 empty:py-0",
      className
    )}
    {...props}
  />
);

const SelectContent = ({
  className,
  children,
  side = "bottom",
  sideOffset = 4,
  align = "start",
  alignOffset = 0,
  alignItemWithTrigger = true,
  container,
  ...props
}: SelectPrimitive.Popup.Props &
  Pick<
    SelectPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "alignItemWithTrigger"
  > &
  Pick<SelectPrimitive.Portal.Props, "container">) => {
  // A searchable select opens below its trigger, so the popup has no scroll arrows and the
  // consumer places the search and list.
  const searchable = React.use(SelectSearchContext) !== null;
  const alignWithTrigger = alignItemWithTrigger && !searchable;

  return (
    <SelectPrimitive.Portal container={container}>
      <SelectPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignWithTrigger}
        className="z-50 select-none"
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          data-align-trigger={alignWithTrigger}
          className={cn(
            "relative isolate z-50 flex max-h-(--available-height) max-w-(--available-width) min-w-36 origin-(--transform-origin) flex-col overflow-hidden rounded-lg surface-overlay text-popover-foreground duration-100 data-[align-trigger=true]:animate-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-start-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        >
          {searchable ? (
            children
          ) : (
            <>
              <SelectScrollUpButton />
              <SelectList>{children}</SelectList>
              <SelectScrollDownButton />
            </>
          )}
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
};

const SelectLabel = ({
  className,
  ...props
}: SelectPrimitive.GroupLabel.Props) => (
  <SelectPrimitive.GroupLabel
    data-slot="select-label"
    className={cn(
      "px-2 py-1.5 text-control-sm text-muted-foreground",
      className
    )}
    {...props}
  />
);

const SelectItem = ({
  className,
  children,
  ...props
}: SelectPrimitive.Item.Props) => (
  <SelectPrimitive.Item
    data-slot="select-item"
    className={cn(
      "relative flex row-size w-full cursor-default items-center rounded-md text-control-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground not-data-[variant=error]:data-highlighted:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-control-icon *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-related",
      selectedItemClassName,
      className
    )}
    {...props}
  >
    <SelectPrimitive.ItemText className="flex flex-1 shrink-0 items-center gap-related whitespace-nowrap">
      {children}
    </SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
);

const SelectSeparator = ({
  className,
  ...props
}: SelectPrimitive.Separator.Props) => (
  <SelectPrimitive.Separator
    data-slot="select-separator"
    className={cn("pointer-events-none -mx-1 my-1", className)}
    render={<Separator />}
    {...props}
  />
);

export {
  Select,
  SelectContent,
  SelectEmpty,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectList,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSearch,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};

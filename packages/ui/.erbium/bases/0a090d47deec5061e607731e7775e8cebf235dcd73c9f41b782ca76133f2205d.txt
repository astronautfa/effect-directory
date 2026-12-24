import { Autocomplete as CommandPrimitive } from "@base-ui/react/autocomplete";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { useHotkey } from "@tanstack/react-hotkeys";
import type { RegisterableHotkey } from "@tanstack/react-hotkeys";
import * as React from "react";

import { searchInputClassName } from "@effect-directory/ui/lib/classes/menu-search";
import { focusSearchInput } from "@effect-directory/ui/lib/focus-search-input";
import { ModalHotkeysScope } from "@effect-directory/ui/lib/modal-hotkeys-scope";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import {
  Dialog,
  DialogOverlay,
  DialogPortal,
  DialogDescription,
  DialogTitle,
} from "@effect-directory/ui/components/dialog";
import { Icon } from "@effect-directory/ui/components/icon";
import { Kbd } from "@effect-directory/ui/components/kbd";
import { ScrollArea, scrollFadePaddingClassName } from "@effect-directory/ui/components/scroll-area";
import { Separator } from "@effect-directory/ui/components/separator";

type CommandProps<ItemValue> = Omit<
  CommandPrimitive.Root.Props<ItemValue>,
  "items"
> & {
  items?: readonly ItemValue[];
  className?: string;
};

interface CommandComponent {
  <Items extends readonly { items: readonly unknown[] }[]>(
    props: Omit<
      CommandPrimitive.Root.Props<Items[number]["items"][number]>,
      "items"
    > & {
      items: Items;
      className?: string;
    }
  ): React.JSX.Element;
  <ItemValue>(props: CommandProps<ItemValue>): React.JSX.Element;
}

const Command: CommandComponent = <ItemValue,>({
  className,
  children,
  autoHighlight = "always",
  keepHighlight = true,
  ...props
}: CommandProps<ItemValue>): React.JSX.Element => (
  <CommandPrimitive.Root
    autoHighlight={autoHighlight}
    keepHighlight={keepHighlight}
    {...props}
    inline
    open
  >
    <div
      data-slot="command"
      className={cn(
        "flex min-h-0 w-full flex-col overflow-hidden rounded-xl surface-overlay text-popover-foreground in-data-[slot=dialog-panel]:rounded-none in-data-[slot=dialog-panel]:border-0 in-data-[slot=dialog-panel]:bg-transparent in-data-[slot=dialog-panel]:shadow-none in-data-[slot=drawer-popup]:rounded-none in-data-[slot=drawer-popup]:border-0 in-data-[slot=drawer-popup]:bg-transparent in-data-[slot=drawer-popup]:shadow-none in-data-[slot=popover-content]:rounded-none in-data-[slot=popover-content]:border-0 in-data-[slot=popover-content]:bg-transparent in-data-[slot=popover-content]:shadow-none",
        className
      )}
    >
      {children}
    </div>
  </CommandPrimitive.Root>
);

const CommandCollection = CommandPrimitive.Collection;

const CommandGroupLabel = ({
  className,
  ...props
}: CommandPrimitive.GroupLabel.Props) => (
  <CommandPrimitive.GroupLabel
    data-slot="command-group-label"
    className={cn(
      "px-2 py-1.5 text-control-sm text-muted-foreground",
      className
    )}
    {...props}
  />
);

interface CommandDialogState {
  handle: DialogPrimitive.Handle<unknown>;
  hotkey: RegisterableHotkey | null;
}

const CommandDialogContext = React.createContext<CommandDialogState | null>(
  null
);

const useCommandDialog = (part: string) => {
  const state = React.use(CommandDialogContext);

  if (state === null) {
    throw new Error(`${part} must be used inside CommandDialog.`);
  }

  return state;
};

/*
 * The shortcut opens and closes the palette. It is registered twice, beside the trigger and
 * inside the panel, because the open panel suspends every hotkey registered outside it.
 */
const ToggleOnHotkey = () => {
  const { handle, hotkey } = useCommandDialog("CommandDialog");

  useHotkey(
    hotkey,
    () => {
      if (handle.isOpen) {
        handle.close();
      } else {
        handle.open(null);
      }
    },
    { requireReset: true }
  );

  return null;
};

type CommandDialogProps = Omit<
  DialogPrimitive.Root.Props,
  "children" | "handle" | "modal"
> & {
  children: React.ReactNode;
  /** The shortcut that opens and closes the palette. `null` registers none. */
  hotkey?: RegisterableHotkey | null;
};

/**
 * A command palette. It owns its open state and its shortcut, Mod+K by default: render a
 * `CommandDialogTrigger` and a `CommandDialogPanel` anywhere inside it. Wrap a whole app's frame
 * so a trigger in the sidebar and the shortcut open the same palette.
 *
 * Each palette is its own hotkey scope, so when palettes share a shortcut, TanStack Hotkeys picks
 * one: a palette inside another wins, and among siblings the one mounted last.
 */
const CommandDialog = ({
  hotkey = "Mod+K",
  children,
  ...props
}: CommandDialogProps) => {
  const handle = React.useMemo(() => DialogPrimitive.createHandle(), []);
  const state = React.useMemo(() => ({ handle, hotkey }), [handle, hotkey]);

  return (
    <CommandDialogContext value={state}>
      <Dialog handle={handle} {...props}>
        <ModalHotkeysScope modal={false}>
          <ToggleOnHotkey />
          {children}
        </ModalHotkeysScope>
      </Dialog>
    </CommandDialogContext>
  );
};

const CommandDialogTrigger = ({ ...props }: DialogPrimitive.Trigger.Props) => (
  <DialogPrimitive.Trigger data-slot="command-dialog-trigger" {...props} />
);

/** The palette's shortcut, for its trigger. Renders nothing when the palette has none. */
const CommandDialogShortcut = (
  props: Omit<React.ComponentProps<typeof Kbd>, "hotkey" | "children">
) => {
  const { hotkey } = useCommandDialog("CommandDialogShortcut");

  if (hotkey === null) {
    return null;
  }

  return <Kbd data-slot="command-dialog-shortcut" hotkey={hotkey} {...props} />;
};

/** The palette's modal surface. Place a `Command` directly inside it. */
const CommandDialogPanel = ({
  title = "Command Palette",
  description = "Search for a command to run...",
  children,
  className,
  container,
  ...props
}: DialogPrimitive.Popup.Props &
  Pick<DialogPrimitive.Portal.Props, "container"> & {
    title?: string;
    description?: string;
  }) => (
  <DialogPortal container={container}>
    <DialogOverlay />
    <DialogPrimitive.Viewport
      data-slot="command-dialog-viewport"
      className="fixed inset-0 z-50 flex flex-col items-center px-4 py-[max(--spacing(4),4vh)] sm:py-[10vh]"
    >
      <DialogPrimitive.Popup
        data-slot="dialog-panel"
        className={cn(
          "relative flex max-h-105 min-h-0 w-full max-w-xl flex-col overflow-hidden rounded-xl surface-modal text-caption text-popover-foreground duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          className
        )}
        {...props}
      >
        <ModalHotkeysScope>
          <ToggleOnHotkey />
          <DialogTitle className="sr-only">{title}</DialogTitle>
          <DialogDescription className="sr-only">
            {description}
          </DialogDescription>
          {children}
        </ModalHotkeysScope>
      </DialogPrimitive.Popup>
    </DialogPrimitive.Viewport>
  </DialogPortal>
);

const CommandInput = ({
  className,
  ...props
}: CommandPrimitive.Input.Props) => (
  <div data-slot="command-input-wrapper">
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
      <CommandPrimitive.Input
        data-slot="command-input"
        className={cn(searchInputClassName, className)}
        {...props}
      />
    </div>
    <Separator variant="full" />
  </div>
);

const CommandList = ({
  className,
  children,
  ...props
}: CommandPrimitive.List.Props) => (
  <ScrollArea
    className="flex max-h-72 min-h-0 flex-col overflow-hidden overscroll-contain"
    fade="vertical"
    scrollbar="thin"
    viewportClassName={cn(
      "max-h-72 min-h-0 flex-1 overflow-x-hidden!",
      scrollFadePaddingClassName
    )}
  >
    <CommandPrimitive.List
      data-slot="command-list"
      className={cn(
        "flex flex-col gap-joined outline-none not-empty:p-1",
        className
      )}
      {...props}
    >
      {children}
    </CommandPrimitive.List>
  </ScrollArea>
);

const CommandEmpty = ({
  className,
  ...props
}: CommandPrimitive.Empty.Props) => (
  <CommandPrimitive.Empty
    data-slot="command-empty"
    className={cn(
      "text-center text-control not-empty:py-6 empty:py-0",
      className
    )}
    {...props}
  />
);

const CommandGroup = ({
  className,
  ...props
}: CommandPrimitive.Group.Props) => (
  <CommandPrimitive.Group
    data-slot="command-group"
    className={cn(
      "flex flex-col gap-joined overflow-hidden text-foreground [[hidden]]:hidden",
      className
    )}
    {...props}
  />
);

const CommandSeparator = ({
  className,
  ...props
}: CommandPrimitive.Separator.Props) => (
  <CommandPrimitive.Separator
    data-slot="command-separator"
    render={<Separator />}
    className={cn("-mx-1 my-1", className)}
    {...props}
  />
);

/**
 * A command. Run it from `onClick`, which also handles Enter. In an open palette, the item closes
 * it after running; call `event.preventDefault()` to keep it open.
 */
const CommandItem = ({
  className,
  onClick,
  ...props
}: CommandPrimitive.Item.Props) => {
  const palette = React.use(CommandDialogContext);

  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      onClick={(event) => {
        onClick?.(event);

        if (!event.defaultPrevented && palette?.handle.isOpen === true) {
          palette.handle.close();
        }
      }}
      className={cn(
        "group/command-item relative flex row-size cursor-default items-center rounded-md text-control-sm whitespace-nowrap outline-hidden select-none hover:bg-accent hover:text-accent-foreground data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-control-icon hover:*:[svg]:text-accent-foreground data-highlighted:*:[svg]:text-accent-foreground",
        className
      )}
      {...props}
    />
  );
};

const CommandShortcut = ({
  className,
  ...props
}: React.ComponentProps<typeof Kbd>) => (
  <Kbd
    data-slot="command-shortcut"
    className={cn(
      "ms-auto group-hover/command-item:text-accent-foreground group-data-highlighted/command-item:text-accent-foreground",
      className
    )}
    {...props}
  />
);

export {
  Command,
  CommandDialog,
  CommandDialogPanel,
  CommandDialogShortcut,
  CommandDialogTrigger,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandCollection,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
};

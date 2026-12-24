import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { useControlled } from "@base-ui/utils/useControlled";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useFormatForAria, useHotkey } from "@tanstack/react-hotkeys";
import { useRouter } from "@tanstack/react-router";
import type { AnyRouter, RegisteredRouter } from "@tanstack/react-router";
import { cva } from "class-variance-authority";
import * as React from "react";

import { useEventListener } from "@effect-directory/ui/hooks/use-event-listener";
import { useIsMobile } from "@effect-directory/ui/hooks/use-is-mobile";
import { animateItems } from "@effect-directory/ui/lib/animate-items";
import { ModalHotkeysScope } from "@effect-directory/ui/lib/modal-hotkeys-scope";
import { updateResizeGlow } from "@effect-directory/ui/lib/resize-glow";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import type { CSSVariableStyle } from "@effect-directory/ui/lib/erbium-utils";
import { Button } from "@effect-directory/ui/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@effect-directory/ui/components/collapsible";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@effect-directory/ui/components/context-menu";
import {
  createHoverCardHandle,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@effect-directory/ui/components/hover-card";
import type { HoverCardHandle } from "@effect-directory/ui/components/hover-card";
import { Icon } from "@effect-directory/ui/components/icon";
import { Kbd, KbdHint } from "@effect-directory/ui/components/kbd";
import { linkTarget, TargetLink } from "@effect-directory/ui/components/link";
import type {
  AnyLinkTargetProps,
  HrefTargetProps,
  LinkTargetProps,
  NoTargetProps,
} from "@effect-directory/ui/components/link";
import { Menu, MenuContent, MenuTrigger } from "@effect-directory/ui/components/menu";
import { ScrollArea } from "@effect-directory/ui/components/scroll-area";
import { Separator } from "@effect-directory/ui/components/separator";
import {
  Sheet,
  SheetDescription,
  SheetHeader,
  SheetPanel,
  SheetTitle,
} from "@effect-directory/ui/components/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@effect-directory/ui/components/tooltip";
import { Truncate } from "@effect-directory/ui/components/truncate";
import type { TruncateProps } from "@effect-directory/ui/components/truncate";

/*
 * The sidebar comes in three layers, each usable without the one above it:
 *
 * - The frame (`SidebarRoot`, `SidebarPanel`, `SidebarInset`, `SidebarRail`, `SidebarTrigger`)
 *   places a collapsible, resizable panel beside the page, and a sheet on mobile.
 * - Navigation (`SidebarNav`, `SidebarSection`, `SidebarList`, `SidebarItem` and their parts)
 *   lays out rows. It reads the frame when there is one and works without it, so a settings
 *   dialog or a settings page composes the same rows.
 * - Views (`SidebarViews`, `SidebarView`, `SidebarBack`) swap the panel's navigation, such as
 *   the app's pages for its settings, with a row that leads back.
 */

/* Whether the view around a nav shows; outside `SidebarViews`, every nav does. */
const SidebarViewActiveContext = React.createContext(true);

const SIDEBAR_DRAG_WIDTH_PROPERTY = "--sidebar-drag-width";
const SIDEBAR_KEYBOARD_SHORTCUT = "Mod+B";

// Resize bounds in pixels. Dragging the rail below half the minimum collapses the sidebar.
const SIDEBAR_MIN_WIDTH = 224;
const SIDEBAR_MAX_WIDTH = 352;

// How far one arrow key press moves a focused rail, and how far the pointer travels before a
// press on the rail becomes a drag instead of a click.
const SIDEBAR_RESIZE_STEP = 16;
const SIDEBAR_DRAG_THRESHOLD = 4;

/* ------------------------------------------------------------------------------------------ */
/* Frame                                                                                      */
/* ------------------------------------------------------------------------------------------ */

type SidebarSide = "left" | "right";

type SidebarVariant = "sidebar" | "inset";

/**
 * How the panel collapses on desktop. `offcanvas` slides it away, `icon` narrows it to its
 * rows' icons, and `none` keeps it open. Every panel is a sheet on mobile.
 */
type SidebarCollapsible = "offcanvas" | "icon" | "none";

interface SidebarPanelConfig {
  side: SidebarSide;
  variant: SidebarVariant;
  collapsible: SidebarCollapsible;
}

const defaultPanelConfig: SidebarPanelConfig = {
  collapsible: "offcanvas",
  side: "left",
  variant: "sidebar",
};

interface SidebarContextValue extends SidebarPanelConfig {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
  /** Width in pixels set by resizing. `undefined` keeps the width from `--sidebar-width`. */
  width: number | undefined;
  setWidth: (width: number) => void;
  minWidth: number;
  maxWidth: number;
}

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

// The panel tells the root how it collapses, so the trigger, the rail and the rows follow it.
const SidebarPanelRegistry = React.createContext<
  ((config: SidebarPanelConfig) => void) | null
>(null);

/** The frame's state. Throws outside a `SidebarRoot`. */
const useSidebar = () => {
  const context = React.use(SidebarContext);

  if (!context) {
    throw new Error("useSidebar must be used within a SidebarRoot.");
  }

  return context;
};

/** Whether rows show only their icons: an icon panel, collapsed, on desktop. */
const useIconOnly = () => {
  const context = React.use(SidebarContext);

  return (
    context !== null &&
    !context.isMobile &&
    context.state === "collapsed" &&
    context.collapsible === "icon"
  );
};

/* Closes the mobile sheet once a navigation lands on a new path, so rows need no handler. */
const useCloseSheetOnNavigation = (setOpenMobile: (open: boolean) => void) => {
  const router = useRouter({ warn: false });

  React.useEffect(
    () =>
      router?.subscribe("onResolved", (event) => {
        if (event.pathChanged) {
          setOpenMobile(false);
        }
      }),
    [router, setOpenMobile]
  );
};

interface SidebarRootProps extends React.ComponentProps<"div"> {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Initial width in pixels. Leave unset to use `--sidebar-width`. */
  defaultWidth?: number;
  /** Controlled width in pixels. */
  width?: number;
  /** Called after the rail resizes the panel, with its new width in pixels. */
  onWidthChange?: (width: number) => void;
  /** Smallest width the rail can resize to, in pixels. */
  minWidth?: number;
  /** Largest width the rail can resize to, in pixels. */
  maxWidth?: number;
}

// The mobile sheet portals outside SidebarRoot and needs the same sizing defaults.
const sidebarHeaderSizing =
  "[--sidebar-header-height:calc(var(--control-height-large)+2*var(--space-tight))]";

// The mobile sheet and desktop panel share one inner frame. An inset panel pads the frame
// itself, so its sections and rows line up with the page's edges; a plain panel stays flush and
// lets its sections carry the inset. The fallback covers the mobile sheet, whose portal is
// outside the root's variables.
const sidebarInnerClassName =
  "flex min-h-0 flex-col overflow-hidden bg-sidebar group-data-[variant=inset]/sidebar:bg-transparent group-data-[variant=inset]/sidebar:p-(--sidebar-inset-gap,var(--space-related))";

// Navigation parts can also render outside a sidebar, such as in a settings dialog.
const sidebarItemPadding =
  "px-(--sidebar-item-inset,calc((var(--control-height-large)-0.875rem)/2))";

/**
 * The frame around a sidebar panel and the page beside it. It holds the open state and width,
 * toggles with Mod+B, and closes the mobile sheet after each navigation.
 */
const SidebarRoot = ({
  defaultOpen = true,
  open: openProp,
  onOpenChange,
  defaultWidth,
  width: widthProp,
  onWidthChange,
  minWidth = SIDEBAR_MIN_WIDTH,
  maxWidth = SIDEBAR_MAX_WIDTH,
  className,
  style,
  children,
  ...props
}: SidebarRootProps) => {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = React.useState(false);
  const [panel, setPanel] = React.useState(defaultPanelConfig);

  const [openState, setOpenState] = useControlled({
    controlled: openProp,
    default: defaultOpen,
    name: "SidebarRoot",
    state: "open",
  });

  const [width, setWidthState] = useControlled({
    controlled: widthProp,
    default: defaultWidth,
    name: "SidebarRoot",
    state: "width",
  });

  const fixed = panel.collapsible === "none";
  const open = fixed || openState;

  // Uncontrolled, the root keeps the change itself; either way it reports it.
  const setOpen = React.useCallback(
    (next: boolean) => {
      setOpenState(next);
      onOpenChange?.(next);
    },
    [onOpenChange, setOpenState]
  );

  const setWidth = React.useCallback(
    (next: number) => {
      setWidthState(next);
      onWidthChange?.(next);
    },
    [onWidthChange, setWidthState]
  );

  const toggleSidebar = React.useCallback(() => {
    if (isMobile) {
      setOpenMobile((current) => !current);
    } else if (!fixed) {
      setOpen(!open);
    }
  }, [fixed, isMobile, open, setOpen]);

  useCloseSheetOnNavigation(setOpenMobile);

  const context = React.useMemo<SidebarContextValue>(
    () => ({
      ...panel,
      isMobile,
      maxWidth,
      minWidth,
      open,
      openMobile,
      setOpen,
      setOpenMobile,
      setWidth,
      state: open ? "expanded" : "collapsed",
      toggleSidebar,
      width,
    }),
    [
      panel,
      isMobile,
      maxWidth,
      minWidth,
      open,
      openMobile,
      setOpen,
      setWidth,
      toggleSidebar,
      width,
    ]
  );

  const widthStyle: CSSVariableStyle = { "--sidebar-width": `${width}px` };

  return (
    <SidebarContext value={context}>
      <SidebarPanelRegistry value={setPanel}>
        <div
          data-slot="sidebar-root"
          // Override a width with a class, e.g. `[--sidebar-width:20rem]`; `cn` keeps the last
          // one. `--sidebar-inset-gap` spaces an inset panel and the page from the viewport.
          className={cn(
            "group/sidebar-wrapper flex min-h-svh w-full [--sidebar-drag-width:initial] [--sidebar-inset-gap:var(--space-related)] [--sidebar-width-icon:calc(var(--control-height-large)+2*var(--space-related))] [--sidebar-width:16rem] has-data-[variant=inset]:bg-sidebar data-resizing:cursor-ew-resize data-resizing:select-none",
            sidebarHeaderSizing,
            className
          )}
          style={width === undefined ? style : { ...style, ...widthStyle }}
          {...props}
          data-sidebar-wrapper=""
        >
          {/* Each root is its own hotkey scope, so when sidebars share the shortcut only one
            toggles: a sidebar inside another wins, and among siblings the one mounted last. */}
          <ModalHotkeysScope modal={false}>
            <SidebarToggleHotkey onToggle={toggleSidebar} />
            {children}
          </ModalHotkeysScope>
        </div>
      </SidebarPanelRegistry>
    </SidebarContext>
  );
};

// `requireReset` toggles once per press, so holding the keys does not flicker the sidebar.
const SidebarToggleHotkey = ({ onToggle }: { onToggle: () => void }) => {
  useHotkey(SIDEBAR_KEYBOARD_SHORTCUT, onToggle, {
    meta: { name: "Toggle sidebar" },
    requireReset: true,
  });

  return null;
};

/* The mobile sheet suspends the root's shortcut while it is open, so the sheet registers it
   again to close itself with the same keys. */
const SidebarSheetHotkey = ({ onClose }: { onClose: () => void }) => {
  useHotkey(SIDEBAR_KEYBOARD_SHORTCUT, onClose, {
    meta: { name: "Close sidebar" },
    requireReset: true,
  });

  return null;
};

const sidebarGapVariants = cva(
  "relative w-(--sidebar-rendered-width) bg-transparent transition-[width] duration-panel ease-ui-out group-data-resizing/sidebar-wrapper:transition-none group-data-[collapsible=offcanvas]/sidebar:w-0 group-data-[side=right]/sidebar:rotate-180 motion-reduce:transition-none",
  {
    variants: {
      variant: {
        inset:
          "group-data-[collapsible=icon]/sidebar:w-[calc(var(--control-height-large)+2*var(--sidebar-inset-gap))]",
        sidebar:
          "group-data-[collapsible=icon]/sidebar:w-(--sidebar-width-icon)",
      },
    },
  }
);

const sidebarContainerVariants = cva(
  "fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-rendered-width) transition-[left,right,width] duration-panel ease-ui-out group-data-resizing/sidebar-wrapper:transition-none data-[side=left]:left-0 data-[side=left]:group-data-[collapsible=offcanvas]/sidebar:-left-(--sidebar-rendered-width) data-[side=right]:right-0 data-[side=right]:group-data-[collapsible=offcanvas]/sidebar:-right-(--sidebar-rendered-width) motion-reduce:transition-none md:flex",
  {
    variants: {
      variant: {
        // The inset gap already spaces the panel from the viewport and the page, so its
        // sections add no inline padding of their own and rows line up with the page's edges.
        // The gap is padding on `sidebar-inner`, the element that clips, so a focus ring or a
        // shadow around a full-width control has the gap to draw in. It paints no background
        // there: the page's rim is a shadow just outside its box, under this panel, and the root
        // already fills the frame with the sidebar colour.
        inset:
          "group-data-[collapsible=icon]/sidebar:w-[calc(var(--control-height-large)+2*var(--sidebar-inset-gap))]",
        sidebar:
          "group-data-[collapsible=icon]/sidebar:w-(--sidebar-width-icon) group-data-[side=left]/sidebar:*:data-[slot=sidebar-inner]:ltr:carve-end group-data-[side=right]/sidebar:*:data-[slot=sidebar-inner]:ltr:carve-start group-data-[side=left]/sidebar:*:data-[slot=sidebar-inner]:rtl:carve-start group-data-[side=right]/sidebar:*:data-[slot=sidebar-inner]:rtl:carve-end",
      },
    },
  }
);

interface SidebarPanelProps extends React.ComponentProps<"div"> {
  side?: SidebarSide;
  /** `inset` sets the page beside it on a raised panel. */
  variant?: SidebarVariant;
  collapsible?: SidebarCollapsible;
  /** Where the mobile sheet portals. Defaults to the body. */
  container?: React.ComponentProps<typeof SheetPanel>["container"];
}

/** The sidebar itself: a panel beside the page on desktop and a sheet on mobile. */
const SidebarPanel = ({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  className,
  children,
  dir,
  container,
  ...props
}: SidebarPanelProps) => {
  const { isMobile, state, openMobile, setOpenMobile } = useSidebar();
  const register = React.use(SidebarPanelRegistry);

  React.useLayoutEffect(() => {
    register?.({ collapsible, side, variant });
  }, [collapsible, register, side, variant]);

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetPanel
          container={container}
          dir={dir}
          data-slot="sidebar"
          data-mobile="true"
          data-variant={variant}
          className={cn(
            "group/sidebar w-(--sidebar-width) bg-sidebar p-0 text-sidebar-foreground duration-ui-slow ease-ui-drawer [--sidebar-width:18rem]",
            sidebarHeaderSizing
          )}
          showCloseButton={false}
          side={side}
        >
          <SidebarSheetHotkey
            onClose={() => {
              setOpenMobile(false);
            }}
          />
          <SheetHeader className="sr-only">
            <SheetTitle>Sidebar</SheetTitle>
            <SheetDescription>Displays the mobile sidebar.</SheetDescription>
          </SheetHeader>
          <div
            data-slot="sidebar-inner"
            className={cn(sidebarInnerClassName, "w-full flex-1")}
          >
            {children}
          </div>
        </SheetPanel>
      </Sheet>
    );
  }

  return (
    <div
      className="group/sidebar peer hidden text-sidebar-foreground [--sidebar-rendered-width:var(--sidebar-drag-width,var(--sidebar-width))] md:block ltr:data-[side=right]:order-last rtl:data-[side=left]:order-last"
      data-state={state}
      data-collapsible={state === "collapsed" ? collapsible : ""}
      data-variant={variant}
      data-side={side}
      data-slot="sidebar"
    >
      {/* Holds the panel's place in the layout, since the panel itself is fixed. `side` is
          physical, so the placeholder moves to the side the panel is on in either direction. */}
      <div
        data-slot="sidebar-gap"
        className={sidebarGapVariants({ variant })}
      />
      <div
        data-slot="sidebar-container"
        data-side={side}
        // While a drawer indents the page, the fixed panel stays at the top of the screen.
        className={cn(
          sidebarContainerVariants({ variant }),
          "top-(--drawer-indent-top,0px)",
          className
        )}
        {...props}
        data-sidebar-container=""
      >
        <div
          data-slot="sidebar-inner"
          className={cn(sidebarInnerClassName, "size-full")}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

/** Sidebar frame whose inner panel widens while the sidebar is open. */
const SidebarToggleIcon = ({
  isOpen,
  side,
}: {
  isOpen: boolean;
  side: SidebarSide;
}) => (
  <svg
    aria-hidden="true"
    className={cn(
      "size-3.75 text-muted-foreground rtl:rotate-180",
      side === "right" && "-scale-x-100"
    )}
    data-slot="sidebar-toggle-icon"
    data-state={isOpen ? "open" : "closed"}
    fill="none"
    focusable="false"
    viewBox="0 0 24 24"
  >
    <rect
      height="18"
      rx="4"
      stroke="currentColor"
      strokeWidth="2"
      width="20"
      x="2"
      y="3"
    />
    {/* Scaled rather than resized, so the transition skips layout. */}
    <rect
      className={cn(
        "origin-left transition-[scale] duration-panel ease-ui-out transform-fill motion-reduce:transition-none",
        isOpen ? "scale-x-100" : "scale-x-33"
      )}
      fill="currentColor"
      height="12"
      rx="1"
      width="6"
      x="5"
      y="6"
    />
  </svg>
);

/**
 * Opens and closes the sidebar. A panel that never collapses keeps its trigger for the mobile
 * sheet only.
 */
const SidebarTrigger = ({
  className,
  onClick,
  children,
  hotkeyContainer,
  ...props
}: React.ComponentProps<typeof Button>) => {
  const { toggleSidebar, isMobile, open, openMobile, side, collapsible } =
    useSidebar();

  const isOpen = isMobile ? openMobile : open;
  const formatForAria = useFormatForAria();
  const tooltipId = React.useId();

  const trigger = (
    <Button
      aria-describedby={tooltipId}
      aria-expanded={isOpen}
      aria-keyshortcuts={formatForAria(SIDEBAR_KEYBOARD_SHORTCUT)}
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon-sm"
      className={cn(
        "relative",
        collapsible === "none" && "md:hidden",
        className
      )}
      onClick={(event) => {
        onClick?.(event);
        toggleSidebar();
      }}
      {...props}
    >
      <SidebarToggleIcon isOpen={isOpen} side={side} />
      {children ?? <span className="sr-only">Toggle Sidebar</span>}
      <KbdHint hotkey={SIDEBAR_KEYBOARD_SHORTCUT} container={hotkeyContainer} />
    </Button>
  );

  return (
    <Tooltip>
      <TooltipTrigger render={trigger} />
      <TooltipContent
        id={tooltipId}
        role="tooltip"
        side="bottom"
        container={hotkeyContainer}
      >
        {isOpen ? "Collapse sidebar" : "Expand sidebar"}
        <Kbd hotkey={SIDEBAR_KEYBOARD_SHORTCUT} useSymbols={false} />
      </TooltipContent>
    </Tooltip>
  );
};

const clampWidth = (width: number, minWidth: number, maxWidth: number) =>
  Math.min(Math.max(width, minWidth), maxWidth);

interface RailDrag {
  pointerId: number;
  startX: number;
  startWidth: number;
  // 1 when dragging right widens the sidebar (left side), -1 when it narrows it (right side).
  direction: 1 | -1;
  wrapper: HTMLElement;
  moved: boolean;
  open: boolean;
  width: number;
}

const railElements = (rail: HTMLElement) => ({
  container: rail.closest<HTMLElement>("[data-sidebar-container]"),
  wrapper: rail.closest<HTMLElement>("[data-sidebar-wrapper]"),
});

const clearRailPreview = (wrapper: HTMLElement) => {
  delete wrapper.dataset.resizing;
  wrapper.style.removeProperty(SIDEBAR_DRAG_WIDTH_PROPERTY);
};

const railSide = (rail: HTMLElement): 1 | -1 =>
  railElements(rail).container?.dataset.side === "right" ? -1 : 1;

/**
 * The panel's edge. Dragging it resizes the panel between `minWidth` and `maxWidth`, and
 * dragging past half the minimum collapses it; dragging a collapsed panel's edge opens it
 * again. A click toggles the panel. Focused, it follows the window splitter pattern: arrow
 * keys resize, Home and End jump to the bounds, and Enter toggles. A panel that never
 * collapses has no rail.
 */
const SidebarRail = (props: React.ComponentProps<"div">) => {
  const { collapsible } = useSidebar();

  return collapsible === "none" ? null : <SidebarResizeRail {...props} />;
};

const SidebarResizeRail = ({
  className,
  title,
  onClick,
  onKeyDown,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  ...props
}: React.ComponentProps<"div">) => {
  const { open, setOpen, toggleSidebar, width, setWidth, minWidth, maxWidth } =
    useSidebar();

  const drag = React.useRef<RailDrag | null>(null);
  const suppressClick = React.useRef(false);
  const railRef = React.useRef<HTMLDivElement>(null);
  const tooltipId = React.useId();
  const [measuredWidth, setMeasuredWidth] = React.useState<number>();

  // Assistive technology hears the width before the first resize too, when only CSS sets it.
  React.useLayoutEffect(() => {
    const container =
      railRef.current && railElements(railRef.current).container;

    if (container) {
      setMeasuredWidth(Math.round(container.getBoundingClientRect().width));
    }

    return () => {
      if (drag.current?.moved === true) {
        clearRailPreview(drag.current.wrapper);
      }

      drag.current = null;
    };
  }, []);

  const currentWidth = width ?? measuredWidth ?? minWidth;

  const finishDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const active = drag.current;

    if (!active || active.pointerId !== event.pointerId) {
      return;
    }

    drag.current = null;

    if (active.moved) {
      suppressClick.current = true;
      clearRailPreview(active.wrapper);

      if (active.open) {
        setWidth(active.width);
      }
    }
  };

  const resizeBy = (direction: 1 | -1, delta: number) => {
    if (!open) {
      if (delta * direction > 0) {
        setOpen(true);
      }

      return;
    }

    setWidth(clampWidth(currentWidth + delta * direction, minWidth, maxWidth));
  };

  const rail = (
    <div
      ref={railRef}
      // A focusable window splitter: `hr` is a non-interactive thematic break and cannot take
      // focus, pointer capture, or the resize handlers.
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      aria-describedby={tooltipId}
      aria-valuemin={minWidth}
      aria-valuemax={maxWidth}
      aria-valuenow={open ? currentWidth : 0}
      aria-valuetext={open ? `${currentWidth} pixels` : "Collapsed"}
      tabIndex={0}
      data-slot="sidebar-rail"
      onClick={(event) => {
        onClick?.(event);

        if (suppressClick.current) {
          suppressClick.current = false;

          return;
        }

        toggleSidebar();
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);

        if (event.defaultPrevented) {
          return;
        }

        const direction = railSide(event.currentTarget);

        // Arrow keys are physical: the side's own arrow narrows the sidebar.
        const step = event.shiftKey
          ? SIDEBAR_RESIZE_STEP * 4
          : SIDEBAR_RESIZE_STEP;

        switch (event.key) {
          case "ArrowRight": {
            resizeBy(direction, step);
            break;
          }

          case "ArrowLeft": {
            resizeBy(direction, -step);
            break;
          }

          case "Home": {
            setWidth(minWidth);
            break;
          }

          case "End": {
            setWidth(maxWidth);
            break;
          }

          case "Enter": {
            toggleSidebar();
            break;
          }

          default: {
            return;
          }
        }

        event.preventDefault();
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event);

        if (event.defaultPrevented || event.button !== 0 || drag.current) {
          return;
        }

        const { container, wrapper } = railElements(event.currentTarget);

        if (!container || !wrapper) {
          return;
        }

        const startWidth = open ? container.getBoundingClientRect().width : 0;

        suppressClick.current = false;
        updateResizeGlow(event.currentTarget, event.nativeEvent);
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
          direction: railSide(event.currentTarget),
          moved: false,
          pointerId: event.pointerId,
          startX: event.clientX,
          width: startWidth,
          open,
          startWidth,
          wrapper,
        };
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);

        if (event.isPrimary) {
          updateResizeGlow(event.currentTarget, event.nativeEvent);
        }

        const active = drag.current;

        if (!active || active.pointerId !== event.pointerId) {
          return;
        }

        const delta = (event.clientX - active.startX) * active.direction;

        if (!active.moved) {
          if (Math.abs(delta) < SIDEBAR_DRAG_THRESHOLD) {
            return;
          }

          active.moved = true;
          active.wrapper.dataset.resizing = "";
        }

        const next = active.startWidth + delta;

        if (next < minWidth / 2) {
          if (active.open) {
            active.open = false;
            setOpen(false);
          }

          return;
        }

        if (!active.open) {
          active.open = true;
          setOpen(true);
        }

        // Write the width straight to the root while dragging, so a drag does not re-render
        // every sidebar consumer on each pointer move. The root's state follows on release.
        active.width = clampWidth(next, minWidth, maxWidth);
        active.wrapper.style.setProperty(
          SIDEBAR_DRAG_WIDTH_PROPERTY,
          `${active.width}px`
        );
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        finishDrag(event);
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        finishDrag(event);
      }}
      onLostPointerCapture={(event) => {
        onLostPointerCapture?.(event);
        finishDrag(event);
      }}
      className={cn(
        "resize-glow sidebar-resize-glow absolute inset-y-0 z-20 hidden w-4 cursor-ew-resize touch-none transition-all duration-panel ease-ui-out outline-none group-data-[side=left]/sidebar:-right-4 group-data-[side=right]/sidebar:left-0 after:absolute after:left-[calc(50%-1px)] after:w-px motion-reduce:transition-none sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2",
        "[[data-side=left][data-state=collapsed]_&]:cursor-e-resize rtl:[[data-side=left][data-state=collapsed]_&]:cursor-w-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize rtl:[[data-side=right][data-state=collapsed]_&]:cursor-e-resize",
        "group-data-[state=collapsed]/sidebar:after:w-0.5",
        "group-data-[collapsible=offcanvas]/sidebar:w-2.5 group-data-[collapsible=offcanvas]/sidebar:translate-x-0 rtl:group-data-[collapsible=offcanvas]/sidebar:translate-x-0",
        "[[data-side=left][data-collapsible=offcanvas]_&]:-right-2.5 [[data-side=left][data-collapsible=offcanvas]_&]:after:right-px [[data-side=left][data-collapsible=offcanvas]_&]:after:left-auto",
        "[[data-side=right][data-collapsible=offcanvas]_&]:-left-2.5 [[data-side=right][data-collapsible=offcanvas]_&]:after:left-px",
        "group-data-resizing/sidebar-wrapper:transition-none",
        className
      )}
      {...props}
    />
  );

  return (
    <Tooltip
      disableHoverablePopup
      trackCursorAxis="y"
      onOpenChange={(next, details) => {
        if (next && drag.current) {
          details.cancel();
        }
      }}
    >
      <TooltipTrigger delay={450} render={rail} />
      <TooltipContent
        id={tooltipId}
        role="tooltip"
        side="inline-end"
        sideOffset={6}
        className="flex-col items-start"
      >
        {title === undefined && <span>Drag to resize</span>}
        <div className="flex items-center justify-between gap-related self-stretch">
          <span className={title === undefined ? "opacity-75" : undefined}>
            {title ?? (open ? "Click to collapse" : "Click to expand")}
          </span>
          <Kbd hotkey={SIDEBAR_KEYBOARD_SHORTCUT} useSymbols={false} />
        </div>
      </TooltipContent>
    </Tooltip>
  );
};

/*
 * The page beside the panel. Beside a plain panel it shares the page background. Beside an
 * inset panel it is the raised content surface: `surface-panel` gives it the panel face,
 * perimeter, catchlight and drop shadow above the sidebar's canvas, in both themes, and on
 * mobile it keeps that face so content reads on one colour. When an inset panel collapses
 * offcanvas there is no canvas left to raise it above, so it eases out to the viewport edges
 * and drops its corners and frame. An icon panel stays on screen, so the surface keeps its
 * frame and only takes the gap back at its start edge. `overflow-clip` rounds its content
 * without making it a scroll container, so sticky content in a scrolling page still sticks.
 */
const SidebarInset = ({
  className,
  ...props
}: React.ComponentProps<"main">) => {
  const { variant } = useSidebar();

  return (
    <main
      data-slot="sidebar-inset"
      className={cn(
        "relative flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-clip transition-[margin,border-radius,box-shadow] duration-panel ease-ui-out group-data-resizing/sidebar-wrapper:transition-none motion-reduce:transition-none",
        variant === "inset" ? "bg-surface-panel" : "bg-background",
        "md:peer-data-[variant=inset]:m-(--sidebar-inset-gap) md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:surface-panel md:peer-data-[variant=inset]:peer-data-[side=left]:ml-0 md:peer-data-[variant=inset]:peer-data-[side=right]:mr-0",
        "md:peer-data-[variant=inset]:peer-data-[collapsible=offcanvas]:m-0 md:peer-data-[variant=inset]:peer-data-[collapsible=offcanvas]:rounded-none md:peer-data-[variant=inset]:peer-data-[collapsible=offcanvas]:shadow-none",
        className
      )}
      {...props}
    />
  );
};

/* ------------------------------------------------------------------------------------------ */
/* Structure                                                                                  */
/* ------------------------------------------------------------------------------------------ */

/*
 * Header, sections and footer pad their content from the panel's inline edges. An inset panel
 * already pads its inner frame, so they drop their own inset; a plain panel or a composition
 * outside a panel uses the related spacing token.
 *
 * Nothing changes layout when the panel collapses to icons: the panel only narrows and clips.
 * Rows keep their padding, `--sidebar-item-inset`, which centres a 14px icon in a column one
 * large control wide, the size of a brand mark or an avatar. The icon panel is that column
 * plus the panel's padding, `--space-related`, on both sides; the header band is the column
 * plus `--space-tight` above and below. So icons stay where they are while the
 * width animates, and labels slide under the panel's edge.
 */
const sidebarSectionPadding =
  "px-related group-data-[variant=inset]/sidebar:px-0";

/*
 * The header at the top of the panel centres its first row in a band `--sidebar-header-height`
 * tall, the height of the page's header beside it, so the brand and the page's title share a
 * line. An inset panel and its page start below the same gap, so the band lines up in both
 * variants. Headers further down, such as a view's back row, keep plain padding.
 */
const SidebarHeader = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="sidebar-header"
    className={cn(
      "grid gap-related py-2 [[data-slot=sidebar-inner]>&:first-child]:grid-rows-[minmax(var(--sidebar-header-height),auto)] [[data-slot=sidebar-inner]>&:first-child]:items-center [[data-slot=sidebar-inner]>&:first-child]:pt-0 [[data-slot=sidebar-view]>&:first-child]:grid-rows-[minmax(var(--sidebar-header-height),auto)] [[data-slot=sidebar-view]>&:first-child]:items-center [[data-slot=sidebar-view]>&:first-child]:pt-0",
      sidebarSectionPadding,
      className
    )}
    {...props}
  />
);

const SidebarFooter = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="sidebar-footer"
    className={cn(
      "flex flex-col gap-related carve-top py-2",
      sidebarSectionPadding,
      className
    )}
    {...props}
  />
);

const SidebarSeparator = ({
  className,
  ...props
}: React.ComponentProps<typeof Separator>) => (
  <Separator
    data-slot="sidebar-separator"
    variant="inset"
    className={cn("mx-2 w-auto", className)}
    {...props}
  />
);

const NAV_VIEWPORT_SELECTOR = '[data-slot="sidebar-nav-viewport"]';

// `auto`, the initial scroll padding, does not parse and means none.
const pixels = (length: string) =>
  // oxlint-disable-next-line unicorn/prefer-number-coercion -- the length carries a `px` unit.
  Number.parseFloat(length) || 0;

/*
 * Scrolls the nav's own viewport by the least amount that shows the row, like
 * `scrollIntoView({ block: "nearest" })`. That method also scrolls every scrolling ancestor,
 * so a sidebar rendered inside a page, such as a preview on a documentation page, would scroll
 * the page to its sidebar on mount and after each of its navigations. Like the browser, it
 * keeps the row clear of the viewport's scroll padding, where the scroll fade dims the rows.
 */
const revealRow = (row: HTMLElement) => {
  const viewport = row.closest<HTMLElement>(NAV_VIEWPORT_SELECTOR);

  if (!viewport) {
    return;
  }

  const rowRect = row.getBoundingClientRect();
  const viewportRect = viewport.getBoundingClientRect();
  const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(viewport);

  const top = viewportRect.top + pixels(scrollPaddingTop);
  const bottom = viewportRect.bottom - pixels(scrollPaddingBottom);

  if (rowRect.top < top) {
    viewport.scrollTop += rowRect.top - top;
  } else if (rowRect.bottom > bottom) {
    viewport.scrollTop += Math.min(rowRect.bottom - bottom, rowRect.top - top);
  }
};

/*
 * Scrolls the current page's row into view on mount and, under a router, after each
 * navigation, so a long navigation never hides where the reader is. Router links mark that row
 * with `aria-current="page"`; the frame waits for the links to render the new location.
 */
const useRevealCurrentRow = (nav: React.RefObject<HTMLElement | null>) => {
  const router = useRouter({ warn: false });

  React.useEffect(() => {
    let frame = 0;

    const reveal = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const row = nav.current?.querySelector<HTMLElement>(
          '[aria-current="page"]'
        );

        if (row) {
          revealRow(row);
        }
      });
    };

    reveal();
    const unsubscribe = router?.subscribe("onResolved", reveal);

    return () => {
      unsubscribe?.();
      cancelAnimationFrame(frame);
    };
  }, [nav, router]);
};

interface SidebarNavProps extends Omit<
  React.ComponentProps<"nav">,
  "ref" | "aria-label"
> {
  /** Names the navigation landmark, such as "Main" or "Settings". */
  label: string;
  /**
   * Names the nav's scroller for Router's scroll restoration, which otherwise finds it by its
   * place in the page. Give each nav its own, since views keep every nav mounted.
   */
  scrollRestorationId?: string;
}

/*
 * The rows of a nav share one preview card, so moving from row to row moves the open card
 * instead of closing one and opening the next after another delay. Each row with a
 * `SidebarItemPreview` is one of its triggers; its payload is the row's store, so the card reads
 * the latest content without re-rendering the row.
 */

interface SidebarItemPreviewPayload {
  store: SidebarItemStore;
  row: React.RefObject<HTMLLIElement | null>;
}

type SidebarPreviewHandle = HoverCardHandle<SidebarItemPreviewPayload>;

// The nav's card, or `null` where rows show no previews: outside a nav and in the mobile sheet.
const SidebarPreviewContext = React.createContext<SidebarPreviewHandle | null>(
  null
);

// A preview opens only once the nav has been still this long, so scrolling past rows never opens one.
const PREVIEW_SCROLL_SETTLE = 150;

/*
 * The card sits past the edge of the nav's scroller, level with the row, so it covers neither
 * the row's trailing controls nor the scrollbar, in either panel variant, in a collapsed icon
 * panel, and in a nav without a panel, such as one in a settings dialog.
 */
const previewAnchor = (row: HTMLElement) => ({
  contextElement: row,
  getBoundingClientRect: () => {
    const rowRect = row.getBoundingClientRect();

    const edge = (
      row.closest(NAV_VIEWPORT_SELECTOR) ?? row
    ).getBoundingClientRect();

    return new DOMRect(edge.x, rowRect.y, edge.width, rowRect.height);
  },
});

/** Whether a row's ⋯ menu or context menu is open: either takes precedence over its preview. */
const isRowMenuOpen = (trigger: Element | undefined) => {
  const row = trigger?.closest<HTMLElement>('[data-slot="sidebar-item"]');

  return (
    row !== null &&
    row !== undefined &&
    (row.dataset.popupOpen !== undefined ||
      row.querySelector("[data-sidebar-float][data-popup-open]") !== null)
  );
};

/*
 * Closes the card as soon as the nav scrolls, by wheel, scrollbar or a row revealed after a
 * navigation, rather than letting it follow its row out of view. Scrolling inside the card fires
 * on the card's own scroller and keeps it open.
 */
const useClosePreviewOnScroll = (
  nav: React.RefObject<HTMLElement | null>,
  handle: SidebarPreviewHandle,
  lastScrollRef: React.RefObject<number>
) => {
  useEventListener(
    () => nav.current?.closest<HTMLElement>(NAV_VIEWPORT_SELECTOR),
    "scroll",
    () => {
      lastScrollRef.current = performance.now();

      if (handle.isOpen) {
        handle.close();
      }
    }
  );
};

/**
 * The scrolling navigation landmark between the header and the footer. It keeps the current
 * page's row in view, and its rows share one tooltip delay, so moving down the icons of a
 * collapsed panel shows each label at once. Its rows also share one preview card. Sections added
 * or removed after it mounts animate, as rows do in a `SidebarList`.
 */
const SidebarNav = ({
  label,
  scrollRestorationId,
  className,
  children,
  ...props
}: SidebarNavProps) => {
  const nav = React.useRef<HTMLElement>(null);
  const lastScroll = React.useRef(Number.NEGATIVE_INFINITY);
  const frame = React.use(SidebarContext);
  const viewActive = React.use(SidebarViewActiveContext);

  const preview = React.useMemo(
    () => createHoverCardHandle<SidebarItemPreviewPayload>(),
    []
  );

  useRevealCurrentRow(nav);
  useClosePreviewOnScroll(nav, preview, lastScroll);

  // Collapsing or expanding the panel and switching views move the rows from under the card.
  const layout = `${frame?.state}:${viewActive}`;
  const previousLayout = React.useRef(layout);

  React.useEffect(() => {
    if (previousLayout.current !== layout) {
      previousLayout.current = layout;
      preview.close();
    }
  }, [layout, preview]);

  return (
    <ScrollArea
      className="min-h-0 flex-1"
      // The scroll padding is as deep as the fade, so a row scrolled to by a navigation or by
      // keyboard focus stops clear of it. A fixed depth resolves to pixels for `revealRow`.
      viewportClassName="overflow-x-hidden! scroll-fade-10 scroll-py-(--scroll-fade-size)"
      viewportRender={
        <div
          data-slot="sidebar-nav-viewport"
          className="min-h-0 flex-1 group-data-[collapsible=icon]/sidebar:overflow-hidden!"
        />
      }
      contentClassName="flex flex-col gap-0"
      fade="vertical"
      scrollbar="thin"
      scrollRestorationId={scrollRestorationId}
    >
      {/* The collapsed rail has no labels, so its tooltips open at once. */}
      <TooltipProvider delay={0}>
        {/* The mobile sheet fills the screen, leaving a preview nowhere to show. */}
        <SidebarPreviewContext
          value={frame?.isMobile === true ? null : preview}
        >
          <nav
            ref={useMergedRefs(nav, animateItems)}
            data-slot="sidebar-nav"
            aria-label={label}
            className={cn("flex flex-col", className)}
            {...props}
          >
            {children}
          </nav>
        </SidebarPreviewContext>
        <HoverCard
          handle={preview}
          onOpenChange={(open, details) => {
            if (
              open &&
              (performance.now() - lastScroll.current < PREVIEW_SCROLL_SETTLE ||
                isRowMenuOpen(details.trigger))
            ) {
              details.cancel();
            }
          }}
        >
          {({ payload }) =>
            payload === undefined ? null : <ItemPreviewCard {...payload} />
          }
        </HoverCard>
      </TooltipProvider>
    </ScrollArea>
  );
};

const SidebarSectionContext = React.createContext<string | null>(null);

/**
 * A group of rows, named by its label. With a `SidebarSectionTrigger` in place of the label,
 * it collapses; `open`, `defaultOpen` and `onOpenChange` control it.
 */
const SidebarSection = ({
  className,
  defaultOpen = true,
  ...props
}: Omit<React.ComponentProps<typeof Collapsible>, "role">) => {
  const labelId = React.useId();

  return (
    <SidebarSectionContext value={labelId}>
      <Collapsible
        data-slot="sidebar-section"
        // A collapsible block of navigation rows; `fieldset` groups form controls.
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
        role="group"
        aria-labelledby={labelId}
        defaultOpen={defaultOpen}
        className={cn(
          "group/sidebar-section relative flex w-full min-w-0 flex-col py-2",
          sidebarSectionPadding,
          className
        )}
        {...props}
      />
    </SidebarSectionContext>
  );
};

// A section's action floats at the end of its label, so the label leaves room for it.
const sidebarSectionLabelClassName = `group-has-data-[slot=sidebar-section-action]/sidebar-section:pe-8 flex min-h-6 w-full shrink-0 items-center gap-tight rounded-md ${sidebarItemPadding} text-start text-control-sm whitespace-nowrap text-muted-foreground outline-hidden focus-inset transition-[margin,opacity] duration-ui ease-ui-out group-data-[collapsible=icon]/sidebar:-mt-6 group-data-[collapsible=icon]/sidebar:opacity-0 [&>svg]:size-3 [&>svg]:shrink-0`;

const SidebarSectionLabel = ({
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "id">) => (
  <div
    data-slot="sidebar-section-label"
    id={React.use(SidebarSectionContext) ?? undefined}
    className={cn(sidebarSectionLabelClassName, className)}
    {...props}
  />
);

/** The label of a collapsible section, which opens and closes it. */
const SidebarSectionTrigger = ({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof CollapsibleTrigger>, "id">) => (
  <CollapsibleTrigger
    data-slot="sidebar-section-trigger"
    id={React.use(SidebarSectionContext) ?? undefined}
    className={cn(
      sidebarSectionLabelClassName,
      "hover:text-sidebar-foreground",
      className
    )}
    {...props}
  >
    {children}
    <Icon
      name="chevron-down"
      aria-hidden="true"
      className="transition-[rotate] duration-ui ease-ui-move group-aria-expanded/disclosure:rotate-0 motion-reduce:transition-none ltr:-rotate-90 rtl:rotate-90"
    />
  </CollapsibleTrigger>
);

/** A button at the end of a section's label, such as "New chat". Name it with `aria-label`. */
const SidebarSectionAction = ({
  className,
  render,
  ...props
}: useRender.ComponentProps<"button"> & React.ComponentProps<"button">) =>
  useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        className: cn(
          "touch-target absolute inset-e-3 top-2 flex size-6 items-center justify-center rounded-md text-muted-foreground outline-hidden focus-inset transition-opacity duration-ui ease-ui-out group-data-[collapsible=icon]/sidebar:hidden group-data-[variant=inset]/sidebar:inset-e-1 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground engaged:opacity-100 hover-capable:opacity-0 hover-capable:group-hover/sidebar-section:opacity-100 hover-capable:focus-visible:opacity-100 [&>svg]:size-3.5 [&>svg]:shrink-0",
          className
        ),
        type: "button",
      },
      props
    ),
    state: { slot: "sidebar-section-action" },
    render,
  });

/** The rows of a section, which collapse with it. */
const SidebarSectionContent = ({
  className,
  ...props
}: React.ComponentProps<typeof CollapsibleContent>) => (
  <CollapsibleContent
    data-slot="sidebar-section-content"
    className={cn("w-full", className)}
    {...props}
  />
);

/** A list of rows. Rows added or removed after it mounts animate in and out. */
const SidebarList = ({
  className,
  ref,
  ...props
}: React.ComponentProps<"ul">) => (
  <ul
    ref={useMergedRefs(ref, animateItems)}
    data-slot="sidebar-list"
    className={cn("flex w-full min-w-0 flex-col gap-joined", className)}
    {...props}
  />
);

/* ------------------------------------------------------------------------------------------ */
/* Rows                                                                                       */
/* ------------------------------------------------------------------------------------------ */

/*
 * A row is a list item holding one main control (a link or a button) and optional trailing
 * parts: a badge, actions, and a "More actions" menu. The main control stretches its hit area
 * over the whole row, and the trailing controls sit above it.
 *
 * Its menu shows from the ⋯ button and from a right-click or long-press on the row. Base UI
 * treats a menu root inside a context menu's trigger as that context menu's own, so the ⋯
 * menu cannot render inside the row; the row renders both menus beside its item, and the menu
 * parts hand their content up through a small store. Only the popups subscribe to content, so
 * a part publishing on every render re-renders the popups, never the row. A preview hands its
 * content up the same way, to the nav's shared card.
 */

interface SidebarItemMenuSlot {
  children: React.ReactNode;
  searchable: boolean;
  disabled: boolean;
}

interface SidebarItemPreviewSlot {
  children: React.ReactNode;
  className: string | undefined;
}

interface SidebarItemSlots {
  label?: React.ReactNode;
  menu?: SidebarItemMenuSlot;
  contextMenu?: SidebarItemMenuSlot;
  preview?: SidebarItemPreviewSlot;
}

const createItemStore = () => {
  let slots: SidebarItemSlots = {};
  const listeners = new Set<() => void>();

  return {
    get: () => slots,
    set: <Key extends keyof SidebarItemSlots>(
      key: Key,
      value: SidebarItemSlots[Key]
    ) => {
      if (slots[key] === value) {
        return;
      }

      slots = { ...slots, [key]: value };

      for (const listener of listeners) {
        listener();
      }
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
};

type SidebarItemStore = ReturnType<typeof createItemStore>;

interface SidebarItemContextValue {
  store: SidebarItemStore;
  menuHandle: MenuPrimitive.Handle<unknown>;
  labelId: string;
  /** The nav's preview card while the row has a preview to show in it, otherwise `null`. */
  preview: SidebarPreviewHandle | null;
  previewPayload: SidebarItemPreviewPayload;
}

const SidebarItemContext = React.createContext<SidebarItemContextValue | null>(
  null
);

const useSidebarItem = (part: string) => {
  const context = React.use(SidebarItemContext);

  if (!context) {
    throw new Error(`${part} must be used within a SidebarItem.`);
  }

  return context;
};

const useItemSlots = <Selected,>(
  store: SidebarItemStore,
  select: (slots: SidebarItemSlots) => Selected
) => {
  const getSnapshot = () => select(store.get());

  return React.useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot);
};

// Publishes after every render, so the popups show the part's latest content.
const usePublishSlot = <Key extends keyof SidebarItemSlots>(
  store: SidebarItemStore,
  key: Key,
  value: SidebarItemSlots[Key]
) => {
  React.useLayoutEffect(() => {
    store.set(key, value);
  });

  React.useLayoutEffect(
    () => () => {
      store.set(key, undefined);
    },
    [key, store]
  );
};

const selectLabel = (slots: SidebarItemSlots): React.ReactNode => slots.label;
const selectPreview = (slots: SidebarItemSlots) => slots.preview;

const selectHasPreview = (slots: SidebarItemSlots) =>
  slots.preview !== undefined;

const selectMenu = (slots: SidebarItemSlots) => slots.menu;

// The context menu shows its own content, or else the ⋯ menu's.
const selectContextMenu = (slots: SidebarItemSlots) =>
  slots.contextMenu ?? slots.menu;

const menuMode = (slot: SidebarItemMenuSlot | undefined) => {
  if (slot === undefined) {
    return "none";
  }

  if (slot.disabled) {
    return "disabled";
  }

  return slot.searchable ? "searchable" : "on";
};

const selectMenuMode = (slots: SidebarItemSlots) => menuMode(selectMenu(slots));

const selectHasMenus = (slots: SidebarItemSlots) =>
  slots.menu !== undefined || slots.contextMenu !== undefined;

const selectContextMenuMode = (slots: SidebarItemSlots) =>
  menuMode(selectContextMenu(slots));

const ItemMenuContent = ({
  select,
}: {
  select: (slots: SidebarItemSlots) => SidebarItemMenuSlot | undefined;
}): React.ReactNode => {
  const { store } = useSidebarItem("SidebarItem");

  return useItemSlots(store, select)?.children;
};

const ItemLabelText = (): React.ReactNode => {
  const { store } = useSidebarItem("SidebarItem");

  return useItemSlots(store, selectLabel);
};

/* The nav's card while it shows this row's preview. */
const ItemPreviewCard = ({ store, row }: SidebarItemPreviewPayload) => {
  const preview = useItemSlots(store, selectPreview);

  const anchor = React.useCallback(
    () => (row.current ? previewAnchor(row.current) : null),
    [row]
  );

  return (
    <HoverCardContent
      anchor={anchor}
      side="inline-end"
      align="start"
      sideOffset={8}
      className={cn(
        "max-h-(--available-height) max-w-(--available-width)",
        preview?.className
      )}
    >
      {preview?.children}
    </HoverCardContent>
  );
};

/*
 * The row's surface. It takes the hover, current-page and open-menu fills, and shows the focus
 * ring while its main control has keyboard focus, so the ring spans the trailing controls too.
 */
const sidebarItemClassName = cn(
  "group/sidebar-item relative flex min-h-row w-full min-w-0 items-center rounded-md text-control text-sidebar-foreground outline-hidden -outline-offset-2 outline-ring",
  "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground has-data-popup-open:bg-sidebar-accent data-popup-open:bg-sidebar-accent",
  "has-[[data-sidebar-primary]:active]:bg-sidebar-accent-pressed",
  "has-[[data-sidebar-primary][aria-current=page]]:bg-sidebar-accent-pressed has-[[data-sidebar-primary][aria-current=page]]:text-sidebar-primary has-[[data-sidebar-primary][aria-current=true]]:bg-sidebar-accent-pressed has-[[data-sidebar-primary][aria-current=true]]:text-sidebar-primary",
  "has-[[data-sidebar-primary]:focus-visible]:outline-2",
  "transition-opacity duration-ui ease-ui-out has-[[data-sidebar-primary]:disabled]:opacity-50 has-[[data-sidebar-primary][aria-disabled=true]]:opacity-50",
  // Trailing controls keep their distance from the row's end through its padding. Base UI
  // mounts focus guards beside an open menu's trigger, so `:last-child` would not hold.
  "has-data-sidebar-float:pe-1",
  // The width the trailing controls cover, which the label's fade spans.
  "[--sidebar-item-floats:--spacing(6)] has-[[data-sidebar-float]~[data-sidebar-float]]:[--sidebar-item-floats:--spacing(12)]"
);

interface SidebarItemProps extends React.ComponentProps<"li"> {
  /** Identifies the row among its siblings, such as a record's id. */
  value?: string;
}

/**
 * A row. Compose a `SidebarItemLink` or `SidebarItemButton` with its icon and
 * `SidebarItemLabel`, then any `SidebarItemBadge`, `SidebarItemAction` and `SidebarItemMenu`.
 */
const SidebarItem = ({
  value,
  className,
  children,
  ref,
  ...props
}: SidebarItemProps) => {
  const store = React.useMemo(() => createItemStore(), []);
  const menuHandle = React.useMemo(() => MenuPrimitive.createHandle(), []);
  const labelId = React.useId();
  const row = React.useRef<HTMLLIElement>(null);
  const rowRef = useMergedRefs(ref, row);
  const navPreview = React.use(SidebarPreviewContext);
  const menu = useItemSlots(store, selectMenuMode);
  const published = useItemSlots(store, selectHasMenus);
  const publishedContextMenu = useItemSlots(store, selectContextMenuMode);
  const publishedPreview = useItemSlots(store, selectHasPreview);

  // Parts among the row's own children decide from the first render, on the server too; parts
  // nested deeper take over once they mount.
  const declared = partsOf(children);
  const contextMenu = published ? publishedContextMenu : declared.contextMenu;

  const preview = publishedPreview || declared.preview ? navPreview : null;

  const previewPayload = React.useMemo(() => ({ row, store }), [store]);

  const context = React.useMemo(
    () => ({ labelId, menuHandle, preview, previewPayload, store }),
    [labelId, menuHandle, preview, previewPayload, store]
  );

  // A menu opening over the row takes the preview's place.
  const closePreview = (open: boolean) => {
    if (open) {
      preview?.close();
    }
  };

  const rowProps = {
    ...props,
    ref: rowRef,
    className: cn(sidebarItemClassName, className),
    "data-slot": "sidebar-item",
    "data-value": value,
  };

  return (
    <SidebarItemContext value={context}>
      {/* Base UI treats a menu inside a context menu's trigger as the context menu's own, so
          a row without a context menu renders none: a menu in the row works as anywhere. A
          disabled one stays, so turning it on keeps the row's element. */}
      {contextMenu === "none" ? (
        <li {...rowProps}>{children}</li>
      ) : (
        <ContextMenu
          disabled={contextMenu === "disabled"}
          searchable={contextMenu === "searchable"}
          onOpenChange={closePreview}
        >
          <ContextMenuTrigger render={<li {...rowProps} />}>
            {children}
          </ContextMenuTrigger>
          <ContextMenuContent align="start" side="bottom">
            <ItemMenuContent select={selectContextMenu} />
          </ContextMenuContent>
        </ContextMenu>
      )}
      {(menu === "on" || menu === "searchable") && (
        <Menu
          handle={menuHandle}
          searchable={menu === "searchable"}
          onOpenChange={closePreview}
        >
          <MenuContent align="start" side="bottom">
            <ItemMenuContent select={selectMenu} />
          </MenuContent>
        </Menu>
      )}
    </SidebarItemContext>
  );
};

/*
 * The main control. Its `::after` stretches over the row, so a press anywhere on the row
 * activates it. It never narrows below the icon panel's square, so while the panel's width animates the
 * badge and trailing controls slide under the panel's edge instead of squeezing the icon. While a trailing control floats over its end, the end fades out under it.
 */
const sidebarPrimaryClassName = `flex min-h-row min-w-control-lg flex-1 items-center gap-tight self-stretch overflow-hidden rounded-[inherit] ${sidebarItemPadding} py-0.5 text-start outline-hidden after:absolute after:inset-0 after:rounded-[inherit] disabled:pointer-events-none aria-disabled:pointer-events-none hover-capable:sidebar-item-revealed:truncate-fade hover-capable:sidebar-item-revealed:[--truncate-fade-size:calc(var(--sidebar-item-floats)+(--spacing(4)))] [&>svg]:shrink-0 [&>svg:not([class*='size-'])]:size-3.5`;

// Spread rather than written into a props literal, where a hyphenated key would not type.
const primaryAttributes = { "data-sidebar-primary": "" };

/*
 * A collapsed icon panel hides the labels, so the main control names itself in a tooltip. A row
 * with a preview opens the nav's card instead, which names the row too.
 */
const ItemTooltip = ({ trigger }: { trigger: React.ReactElement }) => {
  const iconOnly = useIconOnly();
  const { preview, previewPayload } = useSidebarItem("SidebarItem");

  const control =
    preview === null ? (
      trigger
    ) : (
      <HoverCardTrigger
        handle={preview}
        payload={previewPayload}
        render={trigger}
      />
    );

  return (
    <Tooltip disabled={!iconOnly || preview !== null}>
      <TooltipTrigger render={control} />
      <TooltipContent side="inline-end">
        <ItemLabelText />
      </TooltipContent>
    </Tooltip>
  );
};

interface SidebarItemPrimaryOwnProps {
  /**
   * `lg` leads with a 32px mark, such as a team's logo or an avatar, over two lines of text.
   * A collapsed icon panel shows the mark whole, filling the row's square.
   */
  size?: "default" | "lg";
}

const sidebarPrimarySizeClassName = {
  default: "",
  // An even inset around the mark, which eases to none in a collapsed icon panel, where the
  // mark fills the row's square.
  lg: "p-1 transition-step duration-panel ease-ui-out group-data-[collapsible=icon]/sidebar:p-0 motion-reduce:transition-none *:data-[slot=avatar]:size-8",
} as const;

type SidebarItemLinkProps = HrefTargetProps &
  SidebarItemPrimaryOwnProps & { className?: string };

/**
 * A row's main control that navigates. It takes Router's link options (`to`, `params`,
 * `search`, `activeOptions`), so destinations stay typed, preload ahead of the click, and mark
 * the current page; `href` names a fully built or external URL.
 */
function SidebarItemLink(props: SidebarItemLinkProps): React.ReactElement;

// The link overload restores Router's generics, so `to` and `params` type against the app's
// routes. An intersection rather than `Omit`, which would resolve Router's conditional types
// early and stop `to` inferring from the value, so destinations built from data would not type.
function SidebarItemLink<
  TRouter extends AnyRouter = RegisteredRouter,
  const TFrom extends string = string,
  const TTo extends string | undefined = undefined,
  const TMaskFrom extends string = TFrom,
  const TMaskTo extends string = "",
>(
  props: LinkTargetProps<TRouter, TFrom, TTo, TMaskFrom, TMaskTo> &
    SidebarItemPrimaryOwnProps
): React.ReactElement;

function SidebarItemLink({
  className,
  size = "default",
  ...props
}: (AnyLinkTargetProps & SidebarItemPrimaryOwnProps) | SidebarItemLinkProps) {
  useSidebarItem("SidebarItemLink");

  return (
    <ItemTooltip
      trigger={
        <TargetLink
          {...props}
          {...primaryAttributes}
          data-slot="sidebar-item-link"
          data-size={size}
          className={cn(
            sidebarPrimaryClassName,
            sidebarPrimarySizeClassName[size],
            className
          )}
        />
      }
    />
  );
}

interface SidebarItemButtonProps
  extends
    useRender.ComponentProps<"button">,
    Omit<React.ComponentProps<"button">, "aria-current">,
    SidebarItemPrimaryOwnProps {
  /** Marks the row as the current one, such as the open pane of a settings dialog. */
  active?: boolean;
}

/** A row's main control that runs an action or selects a pane instead of navigating. */
const SidebarItemButton = ({
  active = false,
  size = "default",
  className,
  render,
  ...props
}: SidebarItemButtonProps) => {
  useSidebarItem("SidebarItemButton");

  const button = useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        ...primaryAttributes,
        "aria-current": active ? "true" : undefined,
        className: cn(
          sidebarPrimaryClassName,
          sidebarPrimarySizeClassName[size],
          className
        ),
        type: "button",
      },
      props
    ),
    state: { size, slot: "sidebar-item-button" },
    render,
  });

  return <ItemTooltip trigger={button} />;
};

/**
 * The row's name. It fades out where it runs out of room and shows in full in a tooltip, unless
 * the row has a preview, and it names the row's menu and the collapsed panel's tooltip.
 */
const SidebarItemLabel = ({
  className,
  children,
  ...props
}: Omit<TruncateProps, "id" | "variant" | "tooltip" | "lines">) => {
  const { store, labelId, preview } = useSidebarItem("SidebarItemLabel");
  usePublishSlot(store, "label", children);

  return (
    <Truncate
      id={labelId}
      variant="fade"
      tooltip={preview === null ? { side: "inline-end" } : false}
      // The row's own fade may widen `--truncate-fade-size`; the label keeps its own length.
      className={cn("flex-1 [--truncate-fade-size:--spacing(8)]", className)}
      {...props}
    >
      {children}
    </Truncate>
  );
};

/** Passive metadata at the row's end, such as a count. It hides while the row's controls show. */
const SidebarItemBadge = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  <span
    data-slot="sidebar-item-badge"
    className={cn(
      "pointer-events-none me-1.5 flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md px-1 text-control-sm tabular-nums transition-opacity duration-ui ease-ui-out select-none group-data-[collapsible=icon]/sidebar:hidden hover-capable:sidebar-item-revealed:opacity-0",
      className
    )}
    {...props}
  />
);

/*
 * A trailing control. Where the pointer hovers, it floats over the end of the label and shows
 * while the row is hovered, holds keyboard focus or has a menu open; its negative margin takes
 * it out of the label's width, so showing it never reflows the row. On touch screens it sits
 * in the row and always shows.
 */
const sidebarFloatClassName =
  "relative z-1 flex size-6 shrink-0 touch-target items-center justify-center rounded-md text-sidebar-foreground outline-hidden focus-inset transition-opacity duration-ui ease-ui-out group-data-[collapsible=icon]/sidebar:hidden hover:bg-sidebar-accent-pressed engaged:bg-sidebar-accent-pressed hover-capable:-ms-(--sidebar-item-floats) hover-capable:opacity-0 hover-capable:sidebar-item-revealed:opacity-100 hover-capable:[[data-sidebar-float]~&]:ms-0 [&>svg]:size-3.5 [&>svg]:shrink-0";

const floatAttributes = { "data-sidebar-float": "" };

/** A button at the row's end, such as "Pin". Name it with `aria-label`. */
const SidebarItemAction = ({
  className,
  render,
  ...props
}: useRender.ComponentProps<"button"> & React.ComponentProps<"button">) => {
  useSidebarItem("SidebarItemAction");

  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        ...floatAttributes,
        className: cn(sidebarFloatClassName, className),
        type: "button",
      },
      props
    ),
    state: { slot: "sidebar-item-action" },
    render,
  });
};

interface SidebarItemMenuProps extends Omit<
  MenuPrimitive.Trigger.Props,
  "children" | "handle"
> {
  /**
   * The menu's content, as inside `MenuContent`: a `MenuList` of items, after `MenuSearch`
   * and `MenuEmpty` when searchable. The row's context menu shows it too, unless the row has a
   * `SidebarItemContextMenu`.
   */
  children: React.ReactNode;
  /** Filter the actions with a search field. */
  searchable?: boolean;
  /** Read before the row's label, as in "More actions, Quarterly report". */
  label?: string;
}

/**
 * The row's "More actions" button and the menu it opens. For a row whose actions aren't ready,
 * render it `disabled` rather than leave it out, so the row keeps its element once they are.
 */
const SidebarItemMenu = ({
  children,
  searchable = false,
  disabled = false,
  label = "More actions",
  className,
  ...props
}: SidebarItemMenuProps) => {
  const { store, menuHandle, labelId } = useSidebarItem("SidebarItemMenu");
  const id = React.useId();

  usePublishSlot(store, "menu", { children, disabled, searchable });

  return (
    <MenuTrigger
      handle={menuHandle}
      id={id}
      aria-label={label}
      aria-labelledby={`${id} ${labelId}`}
      disabled={disabled}
      {...floatAttributes}
      data-slot="sidebar-item-menu"
      className={cn(sidebarFloatClassName, className)}
      {...props}
    >
      <Icon name="more-horizontal" aria-hidden="true" />
    </MenuTrigger>
  );
};

interface SidebarItemContextMenuProps {
  /** The context menu's content, as inside `ContextMenuContent`. */
  children?: React.ReactNode;
  /** Filter the actions with a search field. */
  searchable?: boolean;
  /** Leaves right-click to the browser, even when the row has a `SidebarItemMenu`. */
  disabled?: boolean;
}

/**
 * Content for the row's right-click and long-press menu, when it should differ from the ⋯
 * menu's. It renders nothing in place.
 */
const SidebarItemContextMenu = ({
  children,
  searchable = false,
  disabled = false,
}: SidebarItemContextMenuProps) => {
  const { store } = useSidebarItem("SidebarItemContextMenu");
  usePublishSlot(store, "contextMenu", { children, disabled, searchable });

  return null;
};

interface SidebarItemPreviewProps {
  /** The card's content, such as a summary of the row's destination. */
  children: React.ReactNode;
  /** Classes for the card, such as its width. */
  className?: string;
}

/**
 * A preview of the row's destination in a card beside the panel, shown while the pointer rests
 * on the row or the row holds keyboard focus. It renders nothing in place. The nav's rows share
 * one card, which closes as the nav scrolls or a row's menu opens, and the card takes the place
 * of the label's tooltips. Keep its content supplementary: screen readers and touch screens
 * never reach it, and the mobile sheet shows none.
 */
const SidebarItemPreview = ({
  children,
  className,
}: SidebarItemPreviewProps) => {
  const { store } = useSidebarItem("SidebarItemPreview");
  usePublishSlot(store, "preview", { children, className });

  return null;
};

interface MenuPartProps {
  children?: React.ReactNode;
  searchable?: boolean;
  disabled?: boolean;
}

const slotOf = ({ searchable, disabled }: MenuPartProps) => ({
  children: null,
  disabled: disabled === true,
  searchable: searchable === true,
});

/** The context menu and preview that the row's own parts ask for, read before they mount. */
const partsOf = (children: React.ReactNode) => {
  let menu: SidebarItemMenuSlot | undefined;
  let contextMenu: SidebarItemMenuSlot | undefined;
  let preview = false;

  const visit = (nodes: React.ReactNode) => {
    // Reads which parts a row holds; the parts still publish their own content once mounted.
    // oxlint-disable-next-line react/no-react-children
    for (const child of React.Children.toArray(nodes)) {
      if (!React.isValidElement<MenuPartProps>(child)) {
        continue;
      }

      if (child.type === React.Fragment) {
        visit(child.props.children);
      } else if (child.type === SidebarItemMenu) {
        menu = slotOf(child.props);
      } else if (child.type === SidebarItemContextMenu) {
        contextMenu = slotOf(child.props);
      } else if (child.type === SidebarItemPreview) {
        preview = true;
      }
    }
  };

  visit(children);

  return { contextMenu: menuMode(contextMenu ?? menu), preview };
};

/* ------------------------------------------------------------------------------------------ */
/* Views                                                                                      */
/* ------------------------------------------------------------------------------------------ */

const SidebarViewsContext = React.createContext<string | null>(null);

interface SidebarViewsProps extends React.ComponentProps<"div"> {
  /** The `value` of the view to show. */
  value: string;
}

/**
 * Swaps the panel's content between views, such as the app's pages and its settings. A view
 * later in the order slides in from the inline end, an earlier one from the start. Hidden
 * views stay mounted, so they keep their scroll position and section state.
 */
const SidebarViews = ({
  value,
  className,
  children,
  ...props
}: SidebarViewsProps) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const previous = React.useRef(value);

  // Set before paint, in the commit that shows the view, so its entrance takes the direction.
  React.useLayoutEffect(() => {
    const element = ref.current;

    if (!element || previous.current === value) {
      return;
    }

    const order = [
      ...element.querySelectorAll<HTMLElement>(
        ':scope > [data-slot="sidebar-view"]'
      ),
    ].map((view) => view.dataset.value);

    element.dataset.direction =
      order.indexOf(value) < order.indexOf(previous.current)
        ? "back"
        : "forward";

    previous.current = value;
  }, [value]);

  return (
    <SidebarViewsContext value={value}>
      <div
        ref={ref}
        data-slot="sidebar-views"
        className={cn(
          "flex min-h-0 flex-1 flex-col overflow-hidden",
          className
        )}
        {...props}
      >
        {children}
      </div>
    </SidebarViewsContext>
  );
};

/** One view: a header, a nav and a footer, like the panel itself. */
const SidebarView = ({
  value,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "hidden" | "inert"> & {
  value: string;
}) => {
  const active = React.use(SidebarViewsContext) === value;

  return (
    <SidebarViewActiveContext value={active}>
      <div
        data-slot="sidebar-view"
        data-value={value}
        hidden={!active}
        inert={!active}
        className={cn(
          "flex min-h-0 flex-1 flex-col duration-panel ease-ui-out motion-reduce:animate-none",
          "[[data-direction=forward]>&]:animate-in [[data-direction=forward]>&]:slide-in-from-end-6 [[data-direction=forward]>&]:fade-in-0",
          "[[data-direction=back]>&]:animate-in [[data-direction=back]>&]:slide-in-from-start-6 [[data-direction=back]>&]:fade-in-0",
          className
        )}
        {...props}
      />
    </SidebarViewActiveContext>
  );
};

const sidebarBackClassName = `flex min-h-row w-full min-w-0 items-center gap-tight rounded-md ${sidebarItemPadding} text-start text-control text-sidebar-foreground outline-hidden focus-inset hover:bg-sidebar-accent hover:text-sidebar-accent-foreground active:bg-sidebar-accent-pressed [&>svg]:size-3.5 [&>svg]:shrink-0`;

type SidebarBackButtonProps = useRender.ComponentProps<"button"> &
  React.ComponentProps<"button"> &
  NoTargetProps;

/**
 * Leads out of a view, such as from settings back to the app. A link when given `to` or
 * `href`, otherwise a button that switches the view.
 */
function SidebarBack(
  props: SidebarBackButtonProps | HrefTargetProps
): React.ReactElement;

function SidebarBack<
  TRouter extends AnyRouter = RegisteredRouter,
  const TFrom extends string = string,
  const TTo extends string | undefined = undefined,
  const TMaskFrom extends string = TFrom,
  const TMaskTo extends string = "",
>(
  props: LinkTargetProps<TRouter, TFrom, TTo, TMaskFrom, TMaskTo>
): React.ReactElement;

function SidebarBack({
  render,
  to,
  href,
  className,
  children,
  ...props
}:
  | SidebarBackButtonProps
  | HrefTargetProps
  | (AnyLinkTargetProps & Pick<SidebarBackButtonProps, "render">)) {
  const isLink = to !== undefined || href !== undefined;

  const label =
    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Router accepts either a React node or a render function
    typeof children === "function" ? children({ isActive: false }) : children;

  return useRender({
    defaultTagName: "button",
    props: mergeProps(
      {
        children: (
          <>
            <Icon
              name="chevron-left"
              aria-hidden="true"
              className="rtl:rotate-180"
            />
            <span className="min-w-0 truncate">{label}</span>
          </>
        ),
        className: cn(sidebarBackClassName, className),
        type: isLink ? undefined : "button",
      },
      props
    ),
    render: linkTarget({ href, render, to }),
    state: { slot: "sidebar-back" },
  });
}

export {
  SidebarBack,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarItemAction,
  SidebarItemBadge,
  SidebarItemButton,
  SidebarItemContextMenu,
  SidebarItemLabel,
  SidebarItemLink,
  SidebarItemMenu,
  SidebarItemPreview,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarRail,
  SidebarRoot,
  SidebarSection,
  SidebarSectionAction,
  SidebarSectionContent,
  SidebarSectionLabel,
  SidebarSectionTrigger,
  SidebarSeparator,
  SidebarTrigger,
  SidebarView,
  SidebarViews,
  useSidebar,
};

export type {
  SidebarCollapsible,
  SidebarItemButtonProps,
  SidebarItemContextMenuProps,
  SidebarItemLinkProps,
  SidebarItemMenuProps,
  SidebarItemPreviewProps,
  SidebarItemProps,
  SidebarNavProps,
  SidebarPanelProps,
  SidebarRootProps,
  SidebarSide,
  SidebarVariant,
  SidebarViewsProps,
};

import { Toast as ToastPrimitive } from "@base-ui/react/toast";
import type {
  ToastManager as BaseToastManager,
  ToastManagerAddOptions,
  ToastManagerUpdateOptions,
} from "@base-ui/react/toast";
import { useTimeout } from "@base-ui/utils/useTimeout";
import { useDebouncer } from "@tanstack/react-pacer/debouncer";
import * as React from "react";

import { notchBadgeClassName } from "@effect-directory/ui/lib/classes/notch";
import { shake } from "@effect-directory/ui/lib/shake";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import type { CSSVariableStyle } from "@effect-directory/ui/lib/erbium-utils";
import { Button } from "@effect-directory/ui/components/button";
import { useDirection } from "@effect-directory/ui/components/direction";
import { Icon } from "@effect-directory/ui/components/icon";
import { Spinner } from "@effect-directory/ui/components/spinner";

// `loading`, `success`, and `error` match the types Base UI assigns in `toast.promise`.
type ToastType =
  | "default"
  | "loading"
  | "success"
  | "info"
  | "warning"
  | "error";

type WithToastType<T> = Omit<T, "type"> & { type?: ToastType | undefined };

// A toast as Base UI stores it. Its `type` is any string; read it through `toastTypeOf`.
type ToastItem = ToastPrimitive.Root.ToastObject<object>;

type ToastAddOptions = WithToastType<ToastManagerAddOptions<object>>;

type ToastUpdateOptions = WithToastType<ToastManagerUpdateOptions<object>>;

// Writes accept only known toast types. Base UI's manager takes any string, so it is
// assignable to this narrower interface as is.
interface ToastManager extends Pick<
  BaseToastManager<object>,
  "close" | "promise"
> {
  add: (options: ToastAddOptions) => string;
  update: (
    id: string,
    updates: ToastUpdateOptions | ((previous: ToastItem) => ToastUpdateOptions)
  ) => void;
}

const toastTypes: Record<
  ToastType,
  { className: string; icon?: React.ReactNode }
> = {
  default: { className: "surface-overlay text-popover-foreground" },
  error: {
    className:
      "surface-tint-error-soft text-error-soft-foreground [--inline-link:currentcolor]",
    icon: <Icon name="octagon-x" className="text-error" aria-hidden="true" />,
  },
  info: {
    className:
      "surface-tint-info-soft text-info-soft-foreground [--inline-link:currentcolor]",
    icon: <Icon name="info" className="text-info" aria-hidden="true" />,
  },
  loading: {
    className: "surface-overlay text-popover-foreground",
    icon: <Spinner aria-hidden="true" />,
  },
  success: {
    className:
      "surface-tint-success-soft text-success-soft-foreground [--inline-link:currentcolor]",
    icon: (
      <Icon name="circle-check" className="text-success" aria-hidden="true" />
    ),
  },
  warning: {
    className:
      "surface-tint-warning-soft text-warning-soft-foreground [--inline-link:currentcolor]",
    icon: (
      <Icon name="triangle-alert" className="text-warning" aria-hidden="true" />
    ),
  },
};

// Older toasts stay mounted so the expanded viewport can show them.
const VISIBLE_STACK_SIZE = 3;

const isToastType = (type: string): type is ToastType =>
  Object.hasOwn(toastTypes, type);

/** Falls back to `default` for a missing type or one this library does not style. */
const toastTypeOf = (item: ToastItem): ToastType =>
  item.type !== undefined && isToastType(item.type) ? item.type : "default";

const toastManager = ToastPrimitive.createToastManager<object>();

const toast: ToastManager = toastManager;

const useToastManager = () => ToastPrimitive.useToastManager<object>();

const ToastProvider = (props: ToastPrimitive.Provider.Props) => (
  <ToastPrimitive.Provider {...props} />
);

const ToastPortal = (props: ToastPrimitive.Portal.Props) => (
  <ToastPrimitive.Portal data-slot="toast-portal" {...props} />
);

const ToastViewport = ({
  className,
  ...props
}: ToastPrimitive.Viewport.Props) => {
  const direction = useDirection();

  return (
    <ToastPrimitive.Viewport
      data-slot="toast-viewport"
      dir={direction}
      className={cn(
        "group/toast-viewport pointer-events-none fixed inset-x-4 bottom-4 z-50 mx-auto w-auto max-w-sm outline-none sm:inset-s-auto sm:inset-e-4 sm:mx-0 sm:w-full",
        "data-expanded:inset-x-0 data-expanded:bottom-0 data-expanded:flex data-expanded:max-h-dvh data-expanded:max-w-104 data-expanded:scroll-fade-y data-expanded:flex-col-reverse data-expanded:overflow-y-auto data-expanded:p-panel sm:data-expanded:inset-s-auto sm:data-expanded:inset-e-0",
        className
      )}
      {...props}
    />
  );
};

const Toast = ({
  className,
  toast: item,
  ...props
}: Omit<ToastPrimitive.Root.Props, "swipeDirection" | "toast"> & {
  toast: ToastItem;
}) => {
  // Toasts sit at the inline end of the page, so that is the side they swipe away to.
  const swipeDirection = useDirection() === "rtl" ? "left" : "right";

  return (
    <ToastPrimitive.Root
      data-slot="toast"
      data-notch="surface"
      toast={item}
      swipeDirection={swipeDirection}
      className={cn(
        "group/toast pointer-events-auto absolute inset-e-0 bottom-0 z-[calc(1000-var(--toast-index))] w-full origin-bottom rounded-2xl will-change-transform outline-none select-none [--notch-badge-face:var(--surface-top)] [--notch-surface-radius:var(--radius-2xl)] forced-colors:border",
        toastTypes[toastTypeOf(item)].className,
        "[--gap:0.75rem] [--height:var(--toast-frontmost-height,var(--toast-height))] [--offset-y:calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y))] [--peek:0.75rem] [--position-y:calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height)))] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))]",
        // Layout moves use `--move`, exits are quicker (200ms), and reduced motion keeps only the fades.
        "[--fade:300ms] [--move:500ms] data-ending-style:[--fade:200ms] data-ending-style:[--move:200ms] motion-reduce:[--move:0ms] motion-reduce:data-ending-style:[--move:0ms]",
        "h-(--height) transform-[translateX(var(--toast-swipe-movement-x))_translateY(var(--position-y))_scale(var(--scale))] touch-pan-y [transition:transform_var(--move)_cubic-bezier(0.22,1,0.36,1),opacity_var(--fade)_ease-out,height_var(--move)_cubic-bezier(0.22,1,0.36,1),visibility_var(--move),border-shape_var(--notch-duration),--notch-reveal_var(--notch-duration)] data-swiping:transition-none",
        "after:absolute after:inset-s-0 after:top-full after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
        "data-expanded:h-(--toast-height) data-expanded:[--position-y:var(--offset-y)] data-expanded:[--scale:1]",
        "data-limited:invisible data-limited:opacity-0 [&[data-stack-hidden]:not([data-expanded])]:pointer-events-none [&[data-stack-hidden]:not([data-expanded])]:invisible [&[data-stack-hidden]:not([data-expanded])]:opacity-0",
        // Only the edge of a toast behind the front one peeks out, so it holds its close button
        // back until the stack opens, even where there is no hover.
        "[&[data-buried]:not([data-expanded])]:[--notch-corner:var(--notch-corner-rest)] [&[data-buried]:not([data-expanded])]:[--notch-reveal:0] [&[data-buried]:not([data-expanded])]:*:data-[slot=toast-close]:pointer-events-none",
        "data-starting-style:transform-[translateY(150%)] data-starting-style:opacity-0",
        // Auto-dismissed toasts sink back down; swiped toasts keep going toward the inline end.
        "data-ending-style:transform-[translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--position-y)+100%))_scale(var(--scale))] data-ending-style:opacity-0",
        "data-ending-style:data-[swipe-direction=left]:transform-[translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--position-y))_scale(var(--scale))]",
        "data-ending-style:data-[swipe-direction=right]:transform-[translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--position-y))_scale(var(--scale))]",
        className
      )}
      {...props}
    />
  );
};

const ToastContent = ({
  className,
  ...props
}: ToastPrimitive.Content.Props) => (
  <ToastPrimitive.Content
    data-slot="toast-content"
    className={cn(
      "flex items-center gap-related overflow-hidden p-panel transition-opacity duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] data-behind:opacity-0 data-expanded:opacity-100",
      className
    )}
    {...props}
  />
);

const ToastTitle = ({ className, ...props }: ToastPrimitive.Title.Props) => (
  <ToastPrimitive.Title
    data-slot="toast-title"
    className={cn("text-control", className)}
    {...props}
  />
);

const ToastDescription = ({
  className,
  ...props
}: ToastPrimitive.Description.Props) => (
  <ToastPrimitive.Description
    data-slot="toast-description"
    className={cn("inline-links text-caption text-muted-foreground", className)}
    {...props}
  />
);

// Elements are immutable, so one shared default keeps the prop stable across renders.
const toastActionRender = <Button variant="outline" size="sm" />;

const ToastAction = ({
  className,
  render = toastActionRender,
  ...props
}: ToastPrimitive.Action.Props) => (
  <ToastPrimitive.Action
    data-slot="toast-action"
    render={render}
    className={cn("shrink-0", className)}
    {...props}
  />
);

/** Place it directly inside `Toast`, beside `ToastContent`, so the toast is notched around it. */
const ToastClose = ({
  className,
  children,
  ...props
}: ToastPrimitive.Close.Props) => (
  <ToastPrimitive.Close
    data-slot="toast-close"
    data-notch="badge"
    aria-label="Close toast"
    className={cn(notchBadgeClassName, className)}
    {...props}
  >
    {children ?? <Icon name="x" aria-hidden="true" />}
  </ToastPrimitive.Close>
);

// Base UI only exposes the expanded state through hover and focus on the viewport, so the stack
// is revealed by replaying the pointer events it already listens for. Timers pause while it is open.
const REVEAL_SETTLE = 320;
const REVEAL_HOLD = 1400;

// Closes a stack that was fanned out for a repeat, unless a real pointer is over it.
// Base UI collapses it itself when that pointer leaves.
const collapseStack = (viewport: HTMLElement) => {
  if (!viewport.matches(":hover")) {
    viewport.dispatchEvent(new MouseEvent("mouseout", { bubbles: true }));
  }
};

const revealStack = (viewport: HTMLElement) => {
  const opened = !Object.hasOwn(viewport.dataset, "expanded");

  if (opened) {
    viewport.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
  }

  return opened;
};

interface StackCollapse {
  maybeExecute: (viewport: HTMLElement) => void;
  cancel: () => void;
}

const ToasterItem = ({
  item,
  index,
  buried,
  collapse,
}: {
  item: ToastItem;
  index: number;
  buried: boolean;
  collapse: StackCollapse;
}) => {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const previous = React.useRef(item);
  const shakeTimer = useTimeout();
  const { icon } = toastTypes[toastTypeOf(item)];

  // Base UI bumps `updateKey` on every upsert; shake only when nothing visible changed.
  React.useEffect(() => {
    const last = previous.current;
    previous.current = item;

    if (
      last.updateKey === item.updateKey ||
      last.title !== item.title ||
      last.description !== item.description ||
      last.type !== item.type
    ) {
      return;
    }

    const root = rootRef.current;
    const viewport = root?.closest<HTMLElement>('[data-slot="toast-viewport"]');

    // A toast tucked behind a newer one would shake out of sight, so fan the stack out first.
    if (!root || !viewport || !buried) {
      shakeTimer.clear();
      shake(root ?? null);

      return;
    }

    collapse.cancel();
    const opened = revealStack(viewport);
    shakeTimer.start(opened ? REVEAL_SETTLE : 0, () => {
      root.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
      shake(root);
      collapse.maybeExecute(viewport);
    });
  }, [item, buried, collapse, shakeTimer]);

  return (
    <Toast
      ref={rootRef}
      toast={item}
      data-buried={buried ? "" : undefined}
      data-stack-hidden={index >= VISIBLE_STACK_SIZE ? "" : undefined}
    >
      <ToastContent>
        {icon === undefined ? null : (
          <span
            data-slot="toast-icon"
            className="shrink-0 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4"
          >
            {icon}
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-tight">
          <ToastTitle />
          <ToastDescription />
        </div>
        <ToastAction />
      </ToastContent>
      <ToastClose />
    </Toast>
  );
};

const ToasterStack = () => {
  const { toasts } = useToastManager();
  // Each repeat restarts the hold, so the stack closes once the last shake has had its moment.
  const collapse = useDebouncer(collapseStack, { wait: REVEAL_HOLD });

  const stackHeight = toasts.reduce(
    (height, item) => height + (item.height ?? 0),
    0
  );

  // Toasts are newest first; anything after the first one that is not leaving sits behind it.
  const frontIndex = toasts.findIndex(
    (item) => item.transitionStatus !== "ending"
  );

  const stackStyle: CSSVariableStyle = {
    "--toast-stack-height": `calc(${stackHeight}px + ${Math.max(0, toasts.length - 1)} * var(--gap))`,
  };

  return (
    <div
      data-slot="toast-stack"
      className="relative h-0 w-full shrink-0 [--gap:0.75rem] group-data-expanded/toast-viewport:h-(--toast-stack-height)"
      style={stackStyle}
    >
      {toasts.map((item, index) => (
        <ToasterItem
          key={item.id}
          item={item}
          index={index}
          buried={index > frontIndex}
          collapse={collapse}
        />
      ))}
    </div>
  );
};

const subscribeToFullscreen = (notify: () => void) => {
  document.addEventListener("fullscreenchange", notify);

  return () => {
    document.removeEventListener("fullscreenchange", notify);
  };
};

// `undefined`, not `null`, when nothing is fullscreen: Base UI's portal treats a `null`
// container as one still resolving and renders nothing, while `undefined` falls back to the body.
const getFullscreenElement = () =>
  document.fullscreenElement instanceof HTMLElement
    ? document.fullscreenElement
    : undefined;

// The server cannot know about fullscreen.
// oxlint-disable-next-line unicorn/no-useless-undefined -- the snapshot must be `undefined`, not `null`; see above.
const getServerFullscreenElement = () => undefined;

/**
 * Mount once per app. Toasts portal to the body, or into the fullscreen element while one is
 * open, since the browser hides everything outside it. `container` overrides both.
 */
const Toaster = ({
  container,
}: Pick<ToastPrimitive.Portal.Props, "container">) => {
  const fullscreenElement = React.useSyncExternalStore(
    subscribeToFullscreen,
    getFullscreenElement,
    getServerFullscreenElement
  );

  return (
    <ToastProvider toastManager={toastManager} limit={Number.POSITIVE_INFINITY}>
      <ToastPortal container={container ?? fullscreenElement}>
        <ToastViewport>
          <ToasterStack />
        </ToastViewport>
      </ToastPortal>
    </ToastProvider>
  );
};

export {
  Toaster,
  Toast,
  ToastAction,
  ToastClose,
  ToastContent,
  ToastDescription,
  ToastPortal,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  toast,
  useToastManager,
};

export type { ToastItem, ToastManager, ToastType };

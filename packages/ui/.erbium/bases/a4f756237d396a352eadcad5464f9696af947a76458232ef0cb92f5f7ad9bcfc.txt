import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";

import { cn } from "@effect-directory/ui/lib/erbium-utils";

const TooltipProvider = ({
  delay = 0,
  ...props
}: TooltipPrimitive.Provider.Props) => (
  <TooltipPrimitive.Provider
    data-slot="tooltip-provider"
    delay={delay}
    {...props}
  />
);

type TooltipHandle<Payload = unknown> = TooltipPrimitive.Handle<Payload>;

/** Connects several triggers to one tooltip. Pass it to each trigger, with a `payload`, and to the tooltip. */
const createTooltipHandle = <Payload,>(): TooltipHandle<Payload> =>
  TooltipPrimitive.createHandle<Payload>();

const Tooltip = <Payload,>(props: TooltipPrimitive.Root.Props<Payload>) => (
  <TooltipPrimitive.Root data-slot="tooltip" {...props} />
);

const TooltipTrigger = <Payload,>(
  props: TooltipPrimitive.Trigger.Props<Payload>
) => <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;

type TooltipPopupProps = TooltipPrimitive.Popup.Props &
  Pick<
    TooltipPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  > &
  Pick<TooltipPrimitive.Portal.Props, "container">;

const TooltipContent = ({
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  children,
  container,
  ...props
}: TooltipPopupProps) => (
  <TooltipPrimitive.Portal container={container}>
    <TooltipPrimitive.Positioner
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      className="isolate z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom,transform] data-instant:transition-none"
    >
      <TooltipPrimitive.Popup
        data-slot="tooltip-content"
        className={cn(
          "z-50 inline-flex w-fit max-w-xs origin-(--transform-origin) items-center gap-tight rounded-md bg-foreground px-3 py-1.5 text-metadata text-background has-data-[slot=kbd]:pe-1.5 data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-start-2 data-[side=inline-start]:slide-in-from-end-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-sm data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          className
        )}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow className="z-50 size-2.5 translate-y-[calc(-50%-2px)] rotate-45 rounded-xs bg-foreground fill-foreground data-[side=bottom]:top-1 data-[side=inline-end]:-inset-s-1 data-[side=inline-end]:top-1/2! data-[side=inline-end]:-translate-y-1/2 data-[side=inline-start]:-inset-e-1 data-[side=inline-start]:top-1/2! data-[side=inline-start]:-translate-y-1/2 data-[side=left]:top-1/2! data-[side=left]:-right-1 data-[side=left]:-translate-y-1/2 data-[side=right]:top-1/2! data-[side=right]:-left-1 data-[side=right]:-translate-y-1/2 data-[side=top]:-bottom-2.5" />
      </TooltipPrimitive.Popup>
    </TooltipPrimitive.Positioner>
  </TooltipPrimitive.Portal>
);

/**
 * A tooltip with room for a title and a line or two, on the surface popovers use. It only
 * describes its trigger; use `HoverCard` for content the pointer can reach.
 */
const TooltipCard = ({
  className,
  side = "top",
  sideOffset = 8,
  align = "center",
  alignOffset = 0,
  container,
  ...props
}: TooltipPopupProps) => (
  <TooltipPrimitive.Portal container={container}>
    <TooltipPrimitive.Positioner
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      className="isolate z-50"
    >
      <TooltipPrimitive.Popup
        data-slot="tooltip-card"
        className={cn(
          "w-64 max-w-(--available-width) origin-(--transform-origin) rounded-lg surface-overlay p-panel-sm text-caption text-popover-foreground duration-100 data-[side=inline-end]:slide-in-from-start-2 data-[side=inline-start]:slide-in-from-end-2 motion-reduce:animate-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          className
        )}
        {...props}
      />
    </TooltipPrimitive.Positioner>
  </TooltipPrimitive.Portal>
);

export {
  createTooltipHandle,
  Tooltip,
  TooltipCard,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
};

export type { TooltipHandle };

import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import * as React from "react";

import {
  popoverPopupClassName,
  popoverPositionerClassName,
} from "@effect-directory/ui/lib/classes/popover";
import { cn } from "@effect-directory/ui/lib/erbium-utils";

/*
 * Several triggers can share one popover: pass them and the popover the same `handle`, from
 * `createPopoverHandle()`, and give each trigger a `payload`. The popover's children may then be
 * a function of the payload of the trigger that opened it.
 */
type PopoverHandle<Payload = unknown> = PopoverPrimitive.Handle<Payload>;

const createPopoverHandle = <Payload,>(): PopoverHandle<Payload> =>
  PopoverPrimitive.createHandle<Payload>();

const Popover = <Payload,>(props: PopoverPrimitive.Root.Props<Payload>) => (
  <PopoverPrimitive.Root data-slot="popover" {...props} />
);

const PopoverTrigger = ({
  className,
  ...props
}: PopoverPrimitive.Trigger.Props) => (
  <PopoverPrimitive.Trigger
    data-slot="popover-trigger"
    className={cn("group/disclosure", className)}
    {...props}
  />
);

const PopoverContent = ({
  className,
  anchor,
  align = "center",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  container,
  ...props
}: PopoverPrimitive.Popup.Props &
  Pick<
    PopoverPrimitive.Positioner.Props,
    "align" | "alignOffset" | "anchor" | "side" | "sideOffset"
  > &
  Pick<PopoverPrimitive.Portal.Props, "container">) => (
  <PopoverPrimitive.Portal container={container}>
    <PopoverPrimitive.Positioner
      anchor={anchor}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      className={popoverPositionerClassName}
    >
      <PopoverPrimitive.Popup
        data-slot="popover-content"
        className={cn(popoverPopupClassName, className)}
        {...props}
      />
    </PopoverPrimitive.Positioner>
  </PopoverPrimitive.Portal>
);

const PopoverHeader = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="popover-header"
    className={cn("flex flex-col gap-joined text-caption", className)}
    {...props}
  />
);

const PopoverTitle = ({
  className,
  ...props
}: PopoverPrimitive.Title.Props) => (
  <PopoverPrimitive.Title
    data-slot="popover-title"
    className={cn("text-subtitle", className)}
    {...props}
  />
);

const PopoverDescription = ({
  className,
  ...props
}: PopoverPrimitive.Description.Props) => (
  <PopoverPrimitive.Description
    data-slot="popover-description"
    className={cn("inline-links text-muted-foreground", className)}
    {...props}
  />
);

export {
  createPopoverHandle,
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
};

export type { PopoverHandle };

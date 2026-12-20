import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import { useFormatForDisplay, useHotkeyHint } from "@tanstack/react-hotkeys";
import type {
  DisplayHotkey,
  RegisterableHotkey,
} from "@tanstack/react-hotkeys";
import * as React from "react";

import { kbdClassName } from "@effect-directory/ui/lib/classes/kbd";
import { skeletonBlock } from "@effect-directory/ui/lib/skeleton-hints";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import { Badge } from "@effect-directory/ui/components/badge";

type KbdProps = React.ComponentProps<"kbd"> & {
  hotkey?: DisplayHotkey;
  /** Overrides the `HotkeysProvider` setting. Symbols by default. */
  useSymbols?: boolean;
};

const isShortcutText = (
  value: React.ReactNode
): value is DisplayHotkey & string => typeof value === "string";

const Kbd = ({
  className,
  hotkey,
  useSymbols,
  children,
  ...props
}: KbdProps) => {
  // Fills in the provider's platform and, in Chromium, the user's keyboard layout, so a
  // physical binding such as `[KeyW]` reads `Z` on an AZERTY keyboard.
  const formatForDisplay = useFormatForDisplay();

  // Text children are a shortcut too: the formatter normalizes either one.
  const binding = hotkey ?? (isShortcutText(children) ? children : undefined);

  return (
    <kbd
      data-slot="kbd"
      {...skeletonBlock}
      dir="ltr"
      className={cn(kbdClassName, className)}
      {...props}
    >
      {binding === undefined
        ? children
        : formatForDisplay(binding, { useSymbols })}
    </kbd>
  );
};

type KbdHintProps = Pick<
  TooltipPrimitive.Positioner.Props,
  "align" | "alignOffset" | "side" | "sideOffset"
> &
  Pick<TooltipPrimitive.Portal.Props, "container"> & {
    className?: string;
    /** The registered hotkey to reveal. A hotkey that nothing registers never shows. */
    hotkey: RegisterableHotkey | null | undefined;
    /** Show only while every modifier of the hotkey is held. Follows the provider when unset. */
    exact?: boolean;
    /** Overrides the `HotkeysProvider` setting. Symbols by default. */
    useSymbols?: boolean;
  };

/**
 * A shortcut badge outside its container. By default it shows a moment after the user holds a
 * modifier of a hotkey that can fire right now, or starts its sequence, so hotkeys in a suspended
 * scope, such as page shortcuts behind an open dialog, and single keys do not show.
 * `HotkeysProvider` can change the delay, or show hints always or never. The container needs
 * `position: relative`.
 *
 * The badge is anchored with Base UI's positioner rather than drawn inside the container: it
 * never covers the container's content, flips and shifts at viewport edges, and renders in a
 * portal, so `overflow: hidden` ancestors such as button groups do not clip it. It is centred
 * above the container by default, so badges of adjacent controls do not run into each other;
 * `side` and `align` are logical and follow the reading direction (`align="end"` sits on the
 * top right in LTR and the top left in RTL).
 */
const KbdHint = ({
  className,
  hotkey,
  exact,
  side = "top",
  align = "center",
  sideOffset = 4,
  alignOffset = 0,
  useSymbols,
  container,
}: KbdHintProps) => {
  const visible = useHotkeyHint(hotkey, { exact });
  const anchor = React.useRef<HTMLSpanElement>(null);
  const formatForDisplay = useFormatForDisplay();

  if (hotkey === null || hotkey === undefined) {
    return null;
  }

  return (
    <>
      {/* Covers the container, so the positioner anchors to it without a ref from the parent. */}
      <span
        ref={anchor}
        aria-hidden
        data-slot="kbd-hint-anchor"
        className="pointer-events-none absolute inset-0"
      />
      <TooltipPrimitive.Root open={visible}>
        <TooltipPrimitive.Portal container={container}>
          <TooltipPrimitive.Positioner
            anchor={anchor}
            side={side}
            align={align}
            sideOffset={sideOffset}
            alignOffset={alignOffset}
            className="pointer-events-none isolate z-50 data-anchor-hidden:invisible"
          >
            <TooltipPrimitive.Popup
              aria-hidden
              data-slot="kbd-hint"
              className={cn(
                "origin-(--transform-origin) transition-[opacity,scale] duration-100 data-ending-style:scale-90 data-ending-style:opacity-0 data-starting-style:scale-90 data-starting-style:opacity-0 motion-reduce:transition-none",
                className
              )}
            >
              <Badge
                variant="outline"
                className="surface-overlay font-sans"
                render={<kbd dir="ltr" />}
              >
                {formatForDisplay(hotkey, { useSymbols })}
              </Badge>
            </TooltipPrimitive.Popup>
          </TooltipPrimitive.Positioner>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </>
  );
};

export { Kbd, KbdHint };

export type { KbdHintProps };
